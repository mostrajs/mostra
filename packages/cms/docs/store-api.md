# Store API

This page is the reference of the plugin's store routes, which serve published documents to a storefront under `/store/cms`, such as `http://localhost:9000/store/cms` in development. What a collection serves is set by its [`store` config](./collections.md#store-config) and the [`store` config](./fields.md#store-config) of its fields. The Admin's own routes are in [Admin API](./admin-api.md).

## Publishable API key

The routes sit under `/store`, so every request carries a publishable API key in the `x-publishable-api-key` header, as for Medusa's own store routes.

> [!NOTE]
> [Publishable API Key](https://docs.medusajs.com/api/store#publishable-api-key) in Medusa's reference shows how to create a key and send it, with cURL and the JS SDK.

The plugin does not scope documents by the key's sales channels. Any valid key reads every collection in the Store API.

## Select fields

Every route takes `fields` in Medusa's syntax.

> [!NOTE]
> [Select Fields and Relations](https://docs.medusajs.com/api/store#select-fields-and-relations) in Medusa's reference explains `fields`, its `+`, `-` and `*` operators, and the relations limit.

What the plugin adds:

- **The defaults.** Without `fields`, a list answers every public column, and a single document every public column and area. A collection's [`store` config](./collections.md#store-config) can set other defaults.
- **`id` always comes.** `fields=title,slug` answers `id`, `title`, and `slug`.
- **A hidden or unknown name is skipped** without an error. If `internal_note` is hidden, `fields=title,internal_note` answers `id` and `title`.

### Block paths

To select blocks in an area, write a path of the area, the block type, and the field:

| `fields` | Answers |
|---|---|
| `sections` or `*sections` | The whole area, with every block type the area allows. Each block comes with its public fields and its areas. |
| `sections.hero` or `sections.hero.*` | The area's `hero` blocks, whole. Blocks of other types are left out. |
| `sections.hero.heading` | The area's `hero` blocks, with `heading` only. |
| `sections.grid.items.grid_item.title` | The `grid` blocks. In each one, the `items` area holds the `grid_item` blocks with `title` only. |

- A block always keeps its `id` and `mostra_block_type`.
- A path without a block type, such as `sections.heading`, selects nothing.

### Relations limit

Medusa counts each level of a path against the store relations limit, [`http.storeRelationsLimit`](https://docs.medusajs.com/learn/configurations/medusa-config), 3 by default. For example, `sections.hero.heading` has two levels, and `sections.grid.items.grid_item.title` has four.

- A deeper block path answers `400` until you raise the limit.
- Raise it for one collection with `storeRelationsLimit` in its [`store` config](./collections.md#store-config).
- Selecting a whole area, `sections` or `*sections`, stays within the default.

### Custom data

By default, a client cannot select a path the plugin does not know, such as a module link of your own. Your own middleware on `/store/cms/*` can add the path to `req.allowed`, as for Medusa's own store routes. The plugin then reads that data with the document and answers it under the name of the path.

## Pagination

The list route pages as Medusa's lists do, with `limit`, `offset`, and `count`.

> [!NOTE]
> [Pagination](https://docs.medusajs.com/api/store#pagination) in Medusa's reference explains the parameters and the sort order.

A page holds 20 documents by default, or the collection's `store.list.defaultLimit`. It holds at most 100, or 50 when `fields` selects an area. The list sorts by `-mostra_published_at` unless `order` names a public column.

## Workflows

Each route runs a workflow that `@mostrajs/cms/workflows` exports, so your own route or subscriber gets the same answer from it. [Workflows](./workflows.md) lists them.

When your project runs Medusa's [Caching Module](https://docs.medusajs.com/resources/infrastructure-modules/caching), the routes read through it, and every write clears the answers it changed. [Cache](./workflows.md#cache) explains when.

## Documents

Every collection gets these three read-only routes, addressed by its `slug`. They serve published documents only:

- A draft that was never published, an unpublished document, and a deleted document never appear in a list. Reading one of them by its id or slug answers `404`.
- If the collection has [drafts](./drafts.md), the routes keep serving the published content of a document while a newer draft waits. When an editor publishes the draft, the routes serve the new content.

### List documents

`GET /store/cms/:collection`

Lists one page of the collection's published documents, newest published first. Workflow: `listPublishedCmsDocumentsWorkflow`.

**Path parameters**

| Parameter | Type | Description |
|---|---|---|
| `collection` | string | The collection's `slug`. |

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `limit` | number, 1 to 100 | `20`, or the collection's `store.list.defaultLimit` | Documents per page. At most 50 when `fields` selects an area. |
| `offset` | number | `0` | Documents to skip. |
| `order` | string | `-mostra_published_at` | A public column to sort by, with `-` in front for descending order, such as `order=title`. |
| `fields` | string | the route's defaults | The fields to answer, as [Select fields](#select-fields) explains. |
| a filterable field | `true` or `false` for a `boolean`, otherwise one value or a list | - | Lists only the documents whose field matches, such as `featured=true`. A list, such as `tag_ids[]=tag_1&tag_ids[]=tag_2`, matches a document that holds any of its values. Only a field with [`store: { filterable: true }`](./fields.md#store-config) is a parameter, and [Store filters](./fields.md#store-filters) shows what each kind matches. |

**Responses**

`200` answers a page of documents, each as [Get a document](#get-a-document) shows it, without its areas unless `fields` names one. `count` is the number of published documents that match the filters, across all pages.

- **`400`** for a `limit` over 100, with `Use a limit of at most 100`.
- **`400`** for a `limit` over 50 while `fields` selects an area.
- **`400`** for an `order` that names a `richtext` field, an area, a hidden field, or anything that is not a column.
- **`400`** for a `boolean` filter value other than `true` or `false`, for an empty filter value, and for any other key, a filter on a field that is not filterable included.
- **`400`** without a valid publishable API key, or for a `fields` path deeper than the relations limit.
- **`404`** for an unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.
- **`500`** for a config that breaks a rule, as [Config errors](./getting-started.md#config-errors) explains.

A [singleton](./collections.md#singletons) is read through this route, with `limit=1`. Its document is `documents[0]`, absent until the document is first saved. A list leaves areas out by default, so name a singleton's areas in `fields`, such as `fields=title,questions`.

**Example**

```ts tab="JS SDK"
const { documents, count } = await sdk.client.fetch<{
  documents: { id: string; [field: string]: unknown }[]
  count: number
}>("/store/cms/page", {
  query: { fields: "title,slug,cover", featured: true, order: "title", limit: 12 },
})
```

```bash tab="cURL"
curl "http://localhost:9000/store/cms/page?featured=true&order=title&limit=12&fields=title,slug,cover" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "documents": [
    { "id": "cntpage_01JD8Q0Z4V7K", "title": "About us", "slug": "about-us", "cover": null }
  ],
  "count": 1,
  "limit": 12,
  "offset": 0
}
```

### Get a document

`GET /store/cms/:collection/:id`

Returns one published document by its id. Workflow: `getPublishedCmsDocumentWorkflow`.

**Path parameters**

| Parameter | Type | Description |
|---|---|---|
| `collection` | string | The collection's `slug`. |
| `id` | string | The document's id. |

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `fields` | string | every public column and area | The fields to answer, as [Select fields](#select-fields) explains. |

**Responses**

`200` answers the document under `document`. It holds:

- **`id`, `mostra_published_at`, and `updated_at`.** Every answer carries `id`, whatever `fields` selects.
- **`metadata`.** It comes whole when the model has a `metadata` column, and as `null` when it is empty.
- **Every public field, under its name.** A date comes as ISO text, and a list as an array. A `select` or a `combobox` comes as the stored value. A `relationship` comes as the id of the related document, which you fetch with a request of its own. A `richtext` field comes as an object, in [the plugin's rich text format](./rich-text/rendering.md#rich-text-format).
- **Each media field**, as its media record in place of the stored value, as `null`, or as a list of records, as [Media](./media/index.md#media-records) explains.
- **Each area**, as a list of the area's blocks in their order. Each block carries `id`, `mostra_block_type`, its public fields, and its own areas, nested to any depth. A block of a type its area no longer allows is left out, and the server logs a warning with its id.

Any field can be `null`, a required one too. In a collection without drafts, a save checks only the sections it changes. The document goes live even when a required field of another section is empty. Handle each field as one that may be empty, or have every save check the whole document, as [Validation scopes](./validation.md#validation-scopes) explains.

It never holds what the plugin keeps for its own bookkeeping: `mostra_status`, `mostra_created_by`, `mostra_updated_by`, `created_at`, `deleted_at`, and a block's place in its area. Pass every stored link through `sanitizeUrl` before you render it, as [Rendering links](./text-and-links.md#rendering-links) explains.

- **`404`** for a document that is not published, deleted, or unknown, with `Document "<id>" was not found in collection "<slug>"`.
- **`400`** without a valid publishable API key, or for a `fields` path deeper than the relations limit.
- **`404`** for an unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.
- **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{ document: { id: string; [field: string]: unknown } }>(
  "/store/cms/page/cntpage_01JD8Q0Z4V7K"
)
```

```bash tab="cURL"
curl "http://localhost:9000/store/cms/page/cntpage_01JD8Q0Z4V7K" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "document": {
    "id": "cntpage_01JD8Q0Z4V7K",
    "mostra_published_at": "2026-11-20T10:00:00.000Z",
    "updated_at": "2026-11-21T08:30:00.000Z",
    "metadata": null,
    "title": "About us",
    "slug": "about-us",
    "featured": true,
    "cover": { "id": "team-01JD8Q2W.png", "url": "https://cdn.example.com/team-01JD8Q2W.png" },
    "author_id": "cntauth_01JD8P9X2M",
    "sections": [
      {
        "id": "cnthero_01JD8Q5B",
        "mostra_block_type": "hero",
        "heading": "Who we are",
        "image": { "id": "hero-01JD8Q5C.jpg", "url": "https://cdn.example.com/hero-01JD8Q5C.jpg" }
      },
      {
        "id": "cntgrid_01JD8Q6D",
        "mostra_block_type": "grid",
        "items": [
          { "id": "cntitem_01JD8Q6E", "mostra_block_type": "grid_item", "title": "Since 1998" }
        ]
      }
    ]
  }
}
```

### Get a document by slug

`GET /store/cms/:collection/slug/:slug`

Returns one published document by the value of the collection's [`slug` field](./text-and-links.md#slugs). Workflow: `getPublishedCmsDocumentWorkflow`.

**Path parameters**

| Parameter | Type | Description |
|---|---|---|
| `collection` | string | The collection's `slug`. |
| `slug` | string | The document's slug. |

**Query parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `fields` | string | every public column and area | The fields to answer, as [Select fields](#select-fields) explains. |

**Responses**

`200` answers the document under `document`, as [Get a document](#get-a-document) describes it.

- **`404`** for a document that is not published, deleted, or unknown, with `Document with slug "<slug>" was not found in collection "<slug>"`.
- **`404`** for a collection without a slug field, with `Collection "<slug>" has no slug field`.
- **`400`** without a valid publishable API key, or for a `fields` path deeper than the relations limit.
- **`404`** for an unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.
- **`500`** for a config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{ document: { id: string; [field: string]: unknown } }>(
  "/store/cms/page/slug/about-us",
  { query: { fields: "title,sections.hero.heading" } }
)
```

```bash tab="cURL"
curl "http://localhost:9000/store/cms/page/slug/about-us?fields=title,sections.hero.heading" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "document": {
    "id": "cntpage_01JD8Q0Z4V7K",
    "title": "About us",
    "sections": [{ "id": "cnthero_01JD8Q5B", "mostra_block_type": "hero", "heading": "Who we are" }]
  }
}
```
