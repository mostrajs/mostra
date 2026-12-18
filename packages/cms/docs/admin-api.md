# Admin API

This page is the reference of the plugin's Admin routes, under `/admin/cms`, such as `http://localhost:9000/admin/cms` in development. The Admin's **Content** screens call them, and your own Admin code may call them too. The routes that serve published documents to a storefront are in [Store API](./store-api.md).

## Authentication

The routes sit under `/admin`, so Medusa requires an admin user on every request, as for its own Admin routes. It takes the Admin's session, a bearer token, or a secret API key, and answers `401` without one.

> [!NOTE]
> [Authentication](https://docs.medusajs.com/api/admin#authentication) in Medusa's reference shows each way to authenticate, with cURL and the JS SDK. From your own Admin code, `sdk.client.fetch` of the [JS SDK](https://docs.medusajs.com/resources/js-sdk) sends the session for you.

A write stores the admin user's id as `mostra_created_by`, `mostra_updated_by`, and the author of the version. When a secret API key makes the write, the key's id stands there instead.

## Pagination

The list routes page as Medusa's lists do, with `limit`, `offset`, and `count`.

> [!NOTE]
> [Pagination](https://docs.medusajs.com/api/admin#pagination) in Medusa's reference explains the parameters.

Each list takes a `limit` from 1 to 100. A page of documents and a page of versions hold 20 by default, and a page of files 10.

## Workflows

Each route runs a workflow that `@mostrajs/cms/workflows` exports. So a write through a route gets the same checks, version, and event as one your code makes. The `validate` hook you attach runs for every write the routes make, as [Validate hook](./events-and-hooks.md#validate-hook) explains. [Workflows](./workflows.md) lists the workflows.

The Admin routes always read the database. [Cache](./workflows.md#cache) serves the published reads only.

> [!NOTE]
> An error comes in Medusa's shape, `{ type, message }`. [Throwing and Handling Errors](https://docs.medusajs.com/learn/fundamentals/api-routes/errors) in Medusa's docs lists the HTTP status of each `type`.

## Collections

### List collections

`GET /admin/cms/collections`

Returns the registered collections with their document counts, the Admin's routes, and what the media picker needs of the media provider. Workflow: `listCmsCollectionsWorkflow`.

**Responses**

`200` answers:

```ts
{
  collections: (ClientCollection & { count: number })[]
  routes: {
    slug: string
    label: ClientText
    description?: ClientText
    collections: { collection: string; key: string; position?: "main" | "side" }[]
    // the slug of the route above it, and of the routes under it
    parent?: string
    children: string[]
  }[]
  media_provider: { searchable: boolean; maxFileSize: number } | null
}
```

`ClientCollection`, exported from `@mostrajs/cms`, holds a collection's config as the Admin reads it. Each text, `ClientText`, is a string or a translation. `media_provider` is `null` when the config names no provider.

- **`401`** without an admin user, and **`500`** for a config that breaks a rule, as [Config errors](./getting-started.md#config-errors) explains.

**Example**

```ts tab="JS SDK"
const { collections } = await sdk.client.fetch<{ collections: { slug: string; count: number }[] }>(
  "/admin/cms/collections"
)
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "collections": [{ "slug": "page", "count": 12 }],
  "routes": [{ "slug": "pages", "label": "Pages", "collections": [{ "collection": "page", "key": "page" }], "children": [] }],
  "media_provider": { "searchable": false, "maxFileSize": 10485760 }
}
```

## Documents

Every route here takes the collection's `slug` as `:collection`. An unknown collection answers `404`, with `Collection "<slug>" was not found`.

### List documents

`GET /admin/cms/collections/:collection/documents`

Lists one page of the collection's documents, drafts included, without their areas. Workflow: `listCmsDocumentsWorkflow`.

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `q` | string | - | Searches the columns marked `.searchable()`, with Medusa's free-text search. |
| `mostra_status` | `draft` or `published` | - | Lists the documents of that status only. |
| `id` | string, one or several | - | Lists the documents of these ids only. |
| `filters[<field>]` | string, one or several, or a boolean | - | Lists the documents whose field holds one of the values. Every `select`, `relationship`, and `boolean` field is a filter. |
| `order` | string | `-updated_at` | A scalar column to sort by, with `-` in front for descending order. |
| `limit` | number, 1 to 100 | `20` | Documents per page. |
| `offset` | number | `0` | Documents to skip. |

**Responses**

`200` answers `{ documents, count, limit, offset }`. Each document is its row, as [Get a document](#get-a-document) describes it, without its areas, and with `mostra_published_version`, the number of the version that is live.

- **`400`** for a `limit` over 100, for an `order` that is not a scalar column or holds rich text, and for any other key.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { documents, count } = await sdk.client.fetch<{
  documents: { id: string; [column: string]: unknown }[]
  count: number
}>("/admin/cms/collections/page/documents", {
  query: { mostra_status: "published", order: "-updated_at", limit: 10 },
})
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/documents?mostra_status=published&limit=10" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "documents": [
    { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "published", "title": "About us", "mostra_has_unpublished_changes": false, "mostra_published_version": 3 }
  ],
  "count": 1,
  "limit": 10,
  "offset": 0
}
```

### Create a document

`POST /admin/cms/collections/:collection/documents`

Creates a document from its fields and areas. In a collection with drafts, the document starts as a draft with version 1. Without drafts, it is published at once. Workflow: `createCmsDocumentWorkflow`.

**Request body**

The body holds the document's fields and areas by name, up to 2 MB. An area is a list of blocks, as [Saving areas](./blocks.md#saving-areas) shows. A field you leave out gets its [default value](./fields.md#default-values), and an empty slug is filled from its source.

A list's document is checked whole. The first save of a singleton is checked by the [validation scopes](./validation.md#validation-scopes) the body touches.

**Responses**

`200` answers `{ document, latest_version }`, as [Get a document](#get-a-document) describes them.

- **`400`** for a body that does not fit the collection, with a line per problem. Each line is `<path>: <message>`, where the path is the dot path of the field, such as `sections.0.title`. A problem of the whole document is its message alone, or `: <message>` when the message itself starts like `<path>: `.
- **`400`** in a singleton that already holds its document, with `This collection holds one document, which already exists. Edit it instead.`
- **`422`** for a unique value another document holds, with `"<value>" is used by another document`.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{ document: { id: string } }>(
  "/admin/cms/collections/page/documents",
  { method: "POST", body: { title: "About us" } }
)
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "title": "About us" }'
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "draft", "title": "About us", "slug": "about-us" },
  "latest_version": { "id": "cmsver_01JD8Q7F", "version": 1, "status": "draft", "change_type": "save" }
}
```

### Get a document

`GET /admin/cms/collections/:collection/documents/:id`

Returns one document, drafts included, with its latest version. Workflow: `getCmsDocumentWorkflow`.

**Responses**

`200` answers `{ document, latest_version }`:

- **`document`** is the stored row, with every column of the model and `mostra_has_unpublished_changes`. A media field comes as its record, and each area as its blocks, as on the [Store API](./store-api.md#get-a-document). For a published document with changes waiting, the row holds the published content, and `latest_version.snapshot` the changes.
- **`latest_version`** is the version an editor now edits, with its `snapshot`, or `null` in a collection without drafts. It is a `CmsVersionRecord`, exported from `@mostrajs/cms/workflows`:

```ts
type CmsVersionRecord = {
  id: string
  collection: string
  document_id: string
  version: number
  status: "draft" | "published"
  change_type: "save" | "publish" | "unpublish" | "restore"
  restored_from: number | null
  latest: boolean
  changed_fields: string[]
  created_by: string | null
  created_at: string
  snapshot?: Record<string, unknown>
}
```

- **`404`** for a deleted or unknown document.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document, latest_version } = await sdk.client.fetch<{
  document: { id: string; [column: string]: unknown }
  latest_version: { version: number } | null
}>("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K")
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "document": {
    "id": "cntpage_01JD8Q0Z4V7K",
    "mostra_status": "published",
    "mostra_published_at": "2026-11-20T10:00:00.000Z",
    "mostra_created_by": "user_01JD8P1A",
    "mostra_updated_by": "user_01JD8P1A",
    "created_at": "2026-11-19T09:00:00.000Z",
    "updated_at": "2026-11-21T08:30:00.000Z",
    "mostra_has_unpublished_changes": true,
    "title": "About us",
    "cover": { "id": "team-01JD8Q2W.png", "url": "https://cdn.example.com/team-01JD8Q2W.png" },
    "sections": [{ "id": "cnthero_01JD8Q5B", "mostra_block_type": "hero", "heading": "Who we are" }]
  },
  "latest_version": { "id": "cmsver_01JD8Q7F", "version": 4, "status": "draft", "change_type": "save" }
}
```

### Update a document

`POST /admin/cms/collections/:collection/documents/:id`

Saves the fields and areas in the body. A field you leave out keeps its value. The server checks the [validation scopes](./validation.md#validation-scopes) the body touches, each whole, with the stored values of the fields you leave out. Workflow: `updateCmsDocumentWorkflow`.

**Request body**

The document's fields and areas by name, as for a create, up to 2 MB, and:

| Field | Type | Description |
|---|---|---|
| `mostra_base_version` | number or `null` | The number of the version you edited, as [Edit conflicts](./drafts.md#edit-conflicts) explains. `null` for a document without versions. |

**Responses**

`200` answers `{ document, latest_version }`.

- **`400`** for a body that does not fit the collection, with a line per problem, as [Create a document](#create-a-document) describes it.
- **`400`** for a `mostra_base_version` that is not the latest version, with the message that names the newer version.
- **`404`** for a deleted or unknown document.
- **`422`** for a unique value another document holds.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K", {
  method: "POST",
  body: { title: "About the team", mostra_base_version: 4 },
})
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "title": "About the team", "mostra_base_version": 4 }'
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "published", "mostra_has_unpublished_changes": true },
  "latest_version": { "id": "cmsver_01JD8Q8G", "version": 5, "status": "draft", "change_type": "save" }
}
```

### Delete a document

`DELETE /admin/cms/collections/:collection/documents/:id`

Soft-deletes the document, its blocks, and its versions. Workflow: `deleteCmsDocumentWorkflow`.

**Responses**

`200` answers `{ id, object: "cms_document", deleted: true }`.

- **`400`** for the document of a singleton, with `This collection holds one document, which cannot be deleted. Edit it instead.`
- **`404`** for a deleted or unknown document.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K", {
  method: "DELETE",
})
```

```bash tab="cURL"
curl -X DELETE "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{ "id": "cntpage_01JD8Q0Z4V7K", "object": "cms_document", "deleted": true }
```

### Publish a document

`POST /admin/cms/collections/:collection/documents/:id/publish`

Publishes the latest version. Workflow: `publishCmsDocumentWorkflow`.

**Request body**

| Field | Type | Description |
|---|---|---|
| `mostra_base_version` | number or `null` | The number of the version you edited. |

**Responses**

`200` answers `{ document, latest_version }`.

- **`400`** for an empty field that publishing requires, with a line per field, as [Create a document](#create-a-document) describes it.
- **`400`** for a document with nothing new to publish, with `Document "<id>" is already published`.
- **`400`** for a `mostra_base_version` that is not the latest version.
- **`422`** for a unique value another document holds.
- **`401`**, **`404`** for an unknown collection or document, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/publish", {
  method: "POST",
  body: { mostra_base_version: 5 },
})
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/publish" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "mostra_base_version": 5 }'
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "published", "mostra_has_unpublished_changes": false },
  "latest_version": { "id": "cmsver_01JD8Q9H", "version": 6, "status": "published", "change_type": "publish" }
}
```

### Unpublish a document

`POST /admin/cms/collections/:collection/documents/:id/unpublish`

Turns a published document back into a draft. It takes no body. Workflow: `unpublishCmsDocumentWorkflow`.

**Responses**

`200` answers `{ document, latest_version }`.

- **`400`** for a document that is not published, with `Document "<id>" is not published`.
- **`401`**, **`404`** for an unknown collection or document, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/unpublish", {
  method: "POST",
})
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/unpublish" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "draft", "mostra_published_at": null },
  "latest_version": { "id": "cmsver_01JD8QAJ", "version": 7, "status": "draft", "change_type": "unpublish" }
}
```

### Discard changes

`POST /admin/cms/collections/:collection/documents/:id/discard`

Returns a published document to its published content. The drafts stay in the history. Workflow: `discardCmsDocumentDraftWorkflow`.

**Request body**

| Field | Type | Description |
|---|---|---|
| `mostra_base_version` | number or `null` | The number of the version you edited. |

**Responses**

`200` answers `{ document, latest_version }`.

- **`400`** for a document without unpublished changes, with `Document "<id>" has no unpublished changes to discard`.
- **`400`** for a `mostra_base_version` that is not the latest version.
- **`401`**, **`404`** for an unknown collection or document, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/discard", {
  method: "POST",
  body: { mostra_base_version: 5 },
})
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/discard" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "mostra_base_version": 5 }'
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_status": "published", "mostra_has_unpublished_changes": false },
  "latest_version": { "id": "cmsver_01JD8Q7F", "version": 4, "status": "published", "change_type": "publish" }
}
```

### List references

`GET /admin/cms/collections/:collection/documents/:id/references`

Lists the live rows of any collection whose relationship fields point at the document, leaving out the document itself. [Relationships](./relationships.md#deleted-targets) explains when you need it. Workflow: `listCmsReferencesWorkflow`.

**Responses**

`200` answers `{ references }`, each reference `{ collection, field, id }`.

- **`404`** for a deleted or unknown document.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { references } = await sdk.client.fetch<{
  references: { collection: string; field: string; id: string }[]
}>("/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/references")
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/references" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "references": [
    { "collection": "page_settings", "field": "homepage_id", "id": "pgset_01..." }
  ]
}
```

## Versions

In a collection without drafts, every route here answers `400`, with `Drafts and versions are off for this collection, so changes go live when saved.`

### List versions

`GET /admin/cms/collections/:collection/documents/:id/versions`

Lists one page of the document's history, newest first. Workflow: `listCmsDocumentVersionsWorkflow`.

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `limit` | number, 1 to 100 | `20` | Versions per page. |
| `offset` | number | `0` | Versions to skip. |

**Responses**

`200` answers `{ versions, count, limit, offset }`, each version a `CmsVersionRecord`, as [Get a document](#get-a-document) shows it, without its `snapshot`.

- **`404`** for a deleted or unknown document.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { versions } = await sdk.client.fetch<{ versions: { version: number }[] }>(
  "/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions",
  { query: { limit: 10 } }
)
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions?limit=10" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "versions": [{ "id": "cmsver_01JD8Q7F", "version": 4, "status": "draft", "change_type": "save", "changed_fields": ["title"] }],
  "count": 4,
  "limit": 10,
  "offset": 0
}
```

### Get a version

`GET /admin/cms/collections/:collection/documents/:id/versions/:version_id`

Returns one version, with its `snapshot`, the document as that version saved it. Workflow: `getCmsDocumentVersionWorkflow`.

**Responses**

`200` answers `{ version }`.

- **`404`** for an unknown document or version.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { version } = await sdk.client.fetch<{ version: { snapshot: Record<string, unknown> } }>(
  "/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions/cmsver_01JD8Q7F"
)
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions/cmsver_01JD8Q7F" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{ "version": { "id": "cmsver_01JD8Q7F", "version": 4, "snapshot": { "title": "About us" } } }
```

### Restore a version

`POST /admin/cms/collections/:collection/documents/:id/versions/:version_id/restore`

Saves the version's content as a new draft version, as [Restoring a version](./drafts.md#restoring-a-version) explains. Workflow: `restoreCmsDocumentVersionWorkflow`.

**Request body**

| Field | Type | Description |
|---|---|---|
| `mostra_base_version` | number or `null` | The number of the version you edited. |

**Responses**

`200` answers `{ document, latest_version }`.

- **`400`** for content that no longer fits the collection.
- **`400`** for a `mostra_base_version` that is not the latest version.
- **`404`** for an unknown document or version.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
await sdk.client.fetch(
  "/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions/cmsver_01JD8Q6E/restore",
  { method: "POST", body: { mostra_base_version: 4 } }
)
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/documents/cntpage_01JD8Q0Z4V7K/versions/cmsver_01JD8Q6E/restore" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "mostra_base_version": 4 }'
```

```json tab="Result"
{
  "document": { "id": "cntpage_01JD8Q0Z4V7K", "mostra_has_unpublished_changes": true },
  "latest_version": { "id": "cmsver_01JD8QBK", "version": 5, "change_type": "restore", "restored_from": 3 }
}
```

## Validation

The form calls these two routes while an editor types.

### Validate a document

`POST /admin/cms/collections/:collection/validate`

Checks a document as saving it would, and writes nothing. Workflow: `validateCmsDocumentWorkflow`.

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `id` | string | - | The document you edit. The body is checked over its stored values, or over its latest version in a collection with drafts. Its own unique values do not count as taken. |

**Request body**

The document's fields and areas by name. With `id`, send only what changes, as for an update. Only the [validation scopes](./validation.md#validation-scopes) the body touches are checked then. Without `id`, the body is checked as for a create.

**Responses**

`200` answers `{ errors }`, every problem a save would meet, each `{ path, message }`, even when a save would be refused. An empty list means that a save passes these checks.

- **`404`** for an `id` that names no document.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { errors } = await sdk.client.fetch<{ errors: { path: string; message: string }[] }>(
  "/admin/cms/collections/page/validate",
  { method: "POST", body: { title: null } }
)
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/collections/page/validate" \
  -H "Authorization: Bearer {jwt_token}" \
  -H "Content-Type: application/json" \
  --data '{ "title": null }'
```

```json tab="Result"
{ "errors": [{ "path": "title", "message": "Required" }] }
```

### Check a taken value

`GET /admin/cms/collections/:collection/taken-values`

Tells whether a live document already holds a value of a unique column. Workflow: `checkCmsTakenValueWorkflow`.

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `column` | string | - | The unique column. Required. |
| `value` | string | - | The value to check. Required. |
| `id` | string | - | The document you edit, whose own value does not count. |

**Responses**

`200` answers `{ taken, suggestion? }`. `suggestion` is the first free `-<n>` form of the value, such as `about-us-2`. A column that no unique index covers is never taken.

- **`400`** without `column` or `value`.
- **`401`**, **`404`** for an unknown collection, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { taken, suggestion } = await sdk.client.fetch<{ taken: boolean; suggestion?: string }>(
  "/admin/cms/collections/page/taken-values",
  { query: { column: "slug", value: "about-us" } }
)
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/collections/page/taken-values?column=slug&value=about-us" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{ "taken": true, "suggestion": "about-us-2" }
```

## Media

The media picker uses these two routes. The Store API has no media route, as reading a document already returns its records. Both answer `400`, with `The CMS config names no media provider`, when the config names none.

### Upload a file

`POST /admin/cms/media`

Uploads a file through the media provider and returns the record that the provider's `upload` method returned. Workflow: `uploadCmsMediaWorkflow`.

**Request body**

`multipart/form-data` with one `file`.

**Responses**

`200` answers `{ media }`, a [`Media`](./media/index.md#media-records) record.

- **`400`** for a body that holds no file, with `The body holds no "file"`.
- **`400`** for a body that cannot be parsed, for example because it holds a second file, with `The file could not be read: <reason>`.
- **`400`** for a file over `maxFileSize`, with `The file is larger than <n> bytes`.
- **`400`** for a type outside the provider's `mimeTypes`, with `The file type "<type>" is not allowed`.
- **`401`**, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const body = new FormData()
body.append("file", file)

const { media } = await sdk.client.fetch<{ media: { id: string; url: string } }>(
  "/admin/cms/media",
  { method: "POST", body }
)
```

```bash tab="cURL"
curl -X POST "http://localhost:9000/admin/cms/media" \
  -H "Authorization: Bearer {jwt_token}" \
  -F "file=@team.png"
```

```json tab="Result"
{
  "media": {
    "id": "team-01JD8Q2W.png",
    "url": "https://cdn.example.com/team-01JD8Q2W.png",
    "filename": "team.png",
    "mime_type": "image/png",
    "size": 48213
  }
}
```

### List files

`GET /admin/cms/media`

Searches the media provider's records through its `list` method. Workflow: `listCmsMediaWorkflow`.

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `q` | string | - | The search text. |
| `mime_type` | string, one or several | - | The MIME types to keep, exact or `type/*`. |
| `limit` | number, 1 to 100 | `10` | Records per page. |
| `offset` | number | `0` | Records to skip. |

**Responses**

`200` answers `{ media, count, limit, offset }`, each record a [`Media`](./media/index.md#media-records).

- **`400`** for a provider without `list`, with `The media provider "file" does not support search`.
- **`401`**, and **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { media } = await sdk.client.fetch<{ media: { id: string; url: string }[] }>(
  "/admin/cms/media",
  { query: { q: "team", mime_type: "image/*" } }
)
```

```bash tab="cURL"
curl "http://localhost:9000/admin/cms/media?q=team&mime_type=image/*" \
  -H "Authorization: Bearer {jwt_token}"
```

```json tab="Result"
{
  "media": [{ "id": "team-01JD8Q2W.png", "url": "https://cdn.example.com/team-01JD8Q2W.png" }],
  "count": 1,
  "limit": 10,
  "offset": 0
}
```
