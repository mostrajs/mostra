# Store API

This page is the reference of the plugin's store routes, which serve published documents to a storefront under `/store/cms`, such as `http://localhost:9000/store/cms` in development. What a collection serves is set by the `store` option of the [collection](./collections.md#store-config) and of each of its [fields](./fields.md#store-config). The Admin's own routes are in [Admin API](./admin-api.md).

## Publishable API key

The routes are under `/store`, so every request carries a publishable API key in the `x-publishable-api-key` header, as for Medusa's own store routes.

> [!NOTE]
> [Publishable API Key](https://docs.medusajs.com/api/store#publishable-api-key) in Medusa's reference shows how to create a key and send it, with cURL and the JS SDK.

The plugin does not scope documents by the key's sales channels. Any valid key reads every collection in the Store API.

## JS SDK

The examples on this page call the routes with `sdk.client.fetch` from Medusa's JS SDK. Create the client once in your storefront, with your publishable API key:

```ts
// src/lib/sdk.ts
import Medusa from "@medusajs/js-sdk"

export const sdk = new Medusa({
  baseUrl:
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
    "http://localhost:9000",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
})
```

`sdk.client.fetch` takes the route's path and a `query` object. It encodes arrays and nested objects into the brackets the routes read, so you pass a filter as a plain object. The type argument types the answer.

> [!NOTE]
> [JS SDK](https://docs.medusajs.com/resources/js-sdk) in Medusa's docs explains the client's options and its errors.

## Select fields

Every route takes `fields` in Medusa's syntax: a comma-separated list, where `+` adds a field to the defaults, `-` removes one, and a name without a prefix replaces the defaults.

> [!NOTE]
> [Select Fields and Relations](https://docs.medusajs.com/api/store#select-fields-and-relations) in Medusa's reference explains `fields` and its operators.

What the plugin adds:

- **The defaults.** Without `fields`, a list answers the columns of the document and every public field. The columns are `id`, `mostra_status`, `mostra_published_at`, `updated_at`, and `metadata` when the model has it. A single document adds its areas. The `store` option of the [collection](./collections.md#store-config) can set other defaults.
- **`id` always comes.** `fields=title,slug` answers `id`, `title`, and `slug`.
- **A hidden or unknown name is skipped** without an error. If `internal_note` is hidden, `fields=title,internal_note` answers `id` and `title`.

```ts tab="JS SDK"
const { documents } = await sdk.client.fetch<{
  documents: { id: string; title: string; slug: string }[]
}>("/store/cms/page", {
  query: {
    fields: "title,slug",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page" \
  -d "fields=title,slug" \
  -H "x-publishable-api-key: pk_..."
```

### Authorship

A document answers who created it and who last updated it only when `fields` names `mostra_created_by` and `mostra_updated_by`. Each holds the id of an Admin user, or of a secret API key that made the write.

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{
  document: {
    id: string
    mostra_created_by: string | null
    mostra_updated_by: string | null
  }
}>("/store/cms/page/cntpage_01JD8Q0Z4V7K", {
  query: {
    fields: "+mostra_created_by,+mostra_updated_by",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page/cntpage_01JD8Q0Z4V7K" \
  -d "fields=+mostra_created_by,+mostra_updated_by" \
  -H "x-publishable-api-key: pk_..."
```

### Block paths

To select blocks in an area, write a path of the area, the block type, and the field, such as `sections.hero.heading`:

- **`sections`** or **`*sections`** selects the whole area, with every block type the area allows. Each block comes with its public fields and its areas.
- **`sections.hero`** or **`sections.hero.*`** selects the area's `hero` blocks, whole. Blocks of other types are left out.
- **`sections.hero.heading`** selects the area's `hero` blocks, with `heading` only.
- **`sections.grid.items.grid_item.title`** selects the `grid` blocks. In each one, the `items` area answers its `grid_item` blocks with `title` only.

A block always keeps its `id` and `mostra_block_type`. A path without a block type, such as `sections.heading`, selects nothing.

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{
  document: { id: string; sections: unknown[] }
}>("/store/cms/page/slug/about-us", {
  query: {
    fields: "title,sections.hero.heading",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page/slug/about-us" \
  -d "fields=title,sections.hero.heading" \
  -H "x-publishable-api-key: pk_..."
```

### Related documents

A relation of the collection's model to another collection of your config is read with the document, in `fields`. A post reads its tags and its author, and a tag reads its posts:

- **`+tags.name`** answers each post's published tags, each with `name`.
- **`*tags`** answers each post's published tags, each with the default fields of the tag collection. Like `+`, `*` keeps the post's own defaults.
- **`+author.name`** answers the post's author with `name`, or `null` when the author is not published.
- **`+posts.title`**, on a tag, answers the tag's published posts, each with `title`.

A `belongsTo` answers one document or `null`. A `hasMany` and a `manyToMany` answer a list. The relation needs no `relationship` field, so the other side of a relation works too, such as `posts` on a tag.

```ts tab="JS SDK"
const { documents } = await sdk.client.fetch<{
  documents: {
    id: string
    title: string
    tags: { id: string; name: string }[]
  }[]
}>("/store/cms/post", {
  query: {
    fields: "title,slug,tags.name",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/post" \
  -d "fields=title,slug,tags.name" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "documents": [
    {
      "id": "cntpost_01JD8R1A",
      "title": "Brewing with a V60",
      "slug": "brewing-with-a-v60",
      "tags": [
        {
          "id": "cnttag_01JD8R2B",
          "mostra_status": "published",
          "mostra_published_at": "2026-11-02T09:00:00.000Z",
          "updated_at": "2026-11-02T09:00:00.000Z",
          "name": "Coffee"
        }
      ]
    }
  ],
  "count": 1,
  "limit": 20,
  "offset": 0
}
```

Before a storefront can read related documents, your project does two things:

1. **Your module's service extends `MostraService`.** It leaves draft related documents out in the same read. With `MedusaService`, the request answers `500`. [Models](./models.md#mostraservice) shows how.
2. **Your middleware allows each path.** The plugin allows no relation path by itself. Add the paths to `req.allowed` with Medusa's `allowFields`, on `/store/cms/*`. `tags.name` allows that field, and `tags` allows `*tags`:

```ts
// src/api/middlewares.ts
import {
  allowFields,
  defineMiddlewares,
} from "@medusajs/framework/http"

export default defineMiddlewares({
  routes: [
    {
      // a matcher with a wildcard runs before the plugin's routes
      // validate the query
      matcher: "/store/cms/*",
      middlewares: [
        allowFields(
          "tags",
          "tags.name",
          "author.name",
          "posts.title"
        ),
      ],
    },
  ],
})
```

A path that your middleware does not allow is dropped without an error, as on Medusa's own routes.

A related document answers:

- **`id`, `mostra_status`, `mostra_published_at`, and `updated_at`**, with the fields you name.
- **The default fields of its collection** for `*tags`: its columns and every public field. `*tags` does not read the tag collection's `store.list.defaults`.
- **A media field** as its media record, and **a rich text field** as its document, as on a single document.

What to know about related documents:

- **Dropped paths.** A path to a hidden field, an area, or a key of ids of the related document, such as a tag's `post_ids`, is dropped. So is a path two levels deep, such as `tags.posts.title`, and a path to a collection with `store: false`.
- **Only published documents.** A draft, an unpublished, or a deleted related document is left out of a list. A `belongsTo` to one answers `null`, and its foreign key, such as `author_id`, keeps the id.
- **A key of ids beside its relation.** When `fields` names both `tag_ids` and a path of `tags`, both read one relation. `tag_ids` then answers the ids of the published tags only.

### Relations limit

Medusa counts each level of a path against the [store relations limit](https://docs.medusajs.com/learn/configurations/medusa-config), `http.storeRelationsLimit`, 3 by default. For example, `sections.hero.heading` has two levels, and `sections.grid.items.grid_item.title` has four.

- A deeper block path answers `400` until you raise the limit.
- Raise it for one collection with `storeRelationsLimit` in its `store` option, described in [Collections](./collections.md#store-config).
- Selecting a whole area, `sections` or `*sections`, stays within the default.

### Custom data

By default, a client cannot select a path the plugin does not know, such as a module link of your own. A relation to another collection is a [related document](#related-documents) instead. Your own middleware on `/store/cms/*` can add the path to `req.allowed`, as for Medusa's own store routes. The plugin then reads that data with the document and answers it under the name of the path.

## Languages

Every route answers in the language a request names in the `locale` query parameter, or in the `x-medusa-locale` header. The translations cover the document, its blocks, and its related documents. Without a language, a route answers the original values.

> [!NOTE]
> [Localization](https://docs.medusajs.com/learn/fundamentals/api-routes/localization#how-to-pass-locale-in-api-requests) in Medusa's docs explains the parameter and the header.

```ts tab="JS SDK"
const { documents } = await sdk.client.fetch<{
  documents: { id: string; title: string }[]
}>("/store/cms/page", {
  query: {
    fields: "title",
    locale: "pl-PL",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page" \
  -d "fields=title" \
  -d "locale=pl-PL" \
  -H "x-publishable-api-key: pk_..."
```

A field without a translation answers its original value.

> [!WARNING]
> Write the code with a hyphen, `pl-PL`, not with an underscore, `pl_PL`. A code Medusa does not find gives no error: the route answers `200` with the original values. The case does not matter, so `pl-pl` works too.

## Pagination

The list route pages as Medusa's lists do, with `limit`, `offset`, and `count`.

> [!NOTE]
> [Pagination](https://docs.medusajs.com/api/store#pagination) in Medusa's reference explains the parameters and the sort order.

A page holds 20 documents by default, or the collection's `store.list.defaultLimit`. It holds at most 100, or 50 when `fields` selects an area. The list sorts by `-mostra_published_at` unless `order` names a public column.

```ts tab="JS SDK"
const { documents, count } = await sdk.client.fetch<{
  documents: { id: string }[]
  count: number
}>("/store/cms/post", {
  query: {
    limit: 12,
    offset: 12,
    order: "title",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/post" \
  -d "limit=12" \
  -d "offset=12" \
  -d "order=title" \
  -H "x-publishable-api-key: pk_..."
```

## Filters

The list route filters its documents by the query parameters below. A field is a parameter only when its [Store config](./fields.md#store-config) sets `filterable: true`, and [Store filters](./fields.md#store-filters) shows what each kind of field matches.

Every parameter you send applies, so `?featured=true&tag_ids=cnttag_01JD8R2B` lists the featured posts with that tag. The list serves published documents only, and no filter changes that: `mostra_status` and `deleted_at` are not parameters.

> [!NOTE]
> [Query Parameter Types](https://docs.medusajs.com/api/store#query-parameter-types) in Medusa's reference shows how a URL carries an array or an object. In cURL, `-G` with one `-d` per parameter builds the query string, and a parameter with a `$` goes in `'` quotes.

### Operators

An operator is a key that starts with `$`, such as `published_on[$gte]=2026-10-01`. The list route takes these:

| Operator | Where | Takes | Matches | Details |
|---|---|---|---|---|
| `$eq`, `$ne` | a `date` field | a date, or a list of dates | the dates that are, or are not, one of them | [Dates](#dates) |
| `$in`, `$nin` | a `date` field | a list of dates | the dates in the list, or outside it | [Dates](#dates) |
| `$gt`, `$gte`, `$lt`, `$lte` | a `date` field | a date | the dates after it, from it, before it, or up to it | [Dates](#dates) |
| `$and`, `$or` | the top level, or a relation filter | an array of objects | the documents that match every object, or any of them | [Combining filters](#and-and-or) |
| `$exists` | `id` in a relation filter | `true` only | the documents with any published related document | [Relation filters](#relation-filters) |

Every other field takes a value, or a [list of values](#lists-of-values) that matches any of them, and no operator. Any other operator, such as `$like` or `$contains`, answers `400`.

### Values

Pass a field's value as a query parameter. A `boolean` takes `true` or `false`, and every other kind takes its value as text:

```ts tab="JS SDK"
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    featured: true,
    category_ids: "cntcat_01JD8R4D",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/post" \
  -d "featured=true" \
  -d "category_ids=cntcat_01JD8R4D" \
  -H "x-publishable-api-key: pk_..."
```

A comma does not split a value, so `?labels=salt,pepper` looks for the label `salt,pepper`.

### Lists of values

Pass several values of one field as an array. The list answers the documents that hold any of them:

```ts tab="JS SDK"
// the posts with either tag
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    tag_ids: ["cnttag_01JD8R2B", "cnttag_01JD8R3C"],
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/post" \
  -d "tag_ids[]=cnttag_01JD8R2B" \
  -d "tag_ids[]=cnttag_01JD8R3C" \
  -H "x-publishable-api-key: pk_..."
```

To list the documents that hold every value, use `$and`, as the [section on combining filters](#and-and-or) explains.

### Dates

A `date` field takes one value, a list, or an object of operators. A value is a date, `2026-10-01`, or a date and time with an offset, `2026-10-01T18:00:00Z`. To list one day or one month, give a range from its start to the start of the next one.

The Admin saves a date as midnight in the time zone of the editor's browser, as Medusa's own forms do. 1 October picked in Warsaw is `2026-09-30T22:00:00.000Z`. Write the range with the offset of your editors' time zone:

```ts tab="JS SDK"
// the posts published in October, with editors in Warsaw
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    published_on: {
      $gte: "2026-10-01T00:00:00+02:00",
      $lt: "2026-11-01T00:00:00+01:00",
    },
  },
})
```

```bash tab="cURL"
curl -G 'http://localhost:9000/store/cms/post' \
  --data-urlencode 'published_on[$gte]=2026-10-01T00:00:00+02:00' \
  --data-urlencode 'published_on[$lt]=2026-11-01T00:00:00+01:00' \
  -H "x-publishable-api-key: pk_..."
```

The two offsets differ because the clocks in Warsaw change in October. A date without a time, such as `2026-10-01`, compares as midnight in the time zone of the database connection, which is often UTC.

To show the day the editor picked, format the date in the same time zone. A storefront's server often runs in UTC, where a day picked in Warsaw shows as the day before:

```ts
new Date(post.published_on).toLocaleDateString("en", {
  timeZone: "Europe/Warsaw",
})
```

A date takes the date operators in [Operators](#operators), and no other. A value in another format answers `400`.

### `$and` and `$or`

`$and` and `$or` each take an array of objects. An object takes the parameters of the top level: the filterable fields and the [relations](#relation-filters).

`$or` lists the documents that match any object. The other parameters still apply, so `featured=true` with an `$or` lists the featured posts that match either object:

```ts tab="JS SDK"
// the featured posts with the tag or in the category
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    featured: true,
    $or: [
      {
        tag_ids: "cnttag_01JD8R2B",
      },
      {
        category_ids: "cntcat_01JD8R4D",
      },
    ],
  },
})
```

```bash tab="cURL"
curl -G 'http://localhost:9000/store/cms/post' \
  -d 'featured=true' \
  -d '$or[0][tag_ids]=cnttag_01JD8R2B' \
  -d '$or[1][category_ids]=cntcat_01JD8R4D' \
  -H "x-publishable-api-key: pk_..."
```

`$and` lists the documents that match every object. On a `manyToMany`, it lists the posts with every tag, where a [list of values](#lists-of-values) lists the posts with any of them:

```ts tab="JS SDK"
// the posts with both tags
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    $and: [
      {
        tag_ids: "cnttag_01JD8R2B",
      },
      {
        tag_ids: "cnttag_01JD8R3C",
      },
    ],
  },
})
```

```bash tab="cURL"
curl -G 'http://localhost:9000/store/cms/post' \
  -d '$and[0][tag_ids]=cnttag_01JD8R2B' \
  -d '$and[1][tag_ids]=cnttag_01JD8R3C' \
  -H "x-publishable-api-key: pk_..."
```

What to know about `$and` and `$or`:

- **One level.** An `$and` or `$or` inside an object is dropped. A [relation filter](#relation-filters) takes its own.
- **Unknown keys.** An unknown key inside an object is dropped, and an object left empty is dropped too. So an `$or` with no object left does not filter the list. At the top level, an unknown key answers `400`.

### Relation filters

Each relation of the collection's model to a collection that the Store API serves is a parameter, under the relation's name. It takes an object, and lists the documents that have at least one published related document matching it. For a `belongsTo`, that is the one related document.

The relation needs no `relationship` field, no middleware, and no config of its own. For example, the tag collection lists the tags that have a published post through `posts`, the other side of the posts' `tags`:

```ts tab="JS SDK"
const { documents, count } = await sdk.client.fetch<{
  documents: { id: string; name: string }[]
  count: number
}>("/store/cms/tag", {
  query: {
    fields: "name",
    posts: {
      id: {
        $exists: true,
      },
    },
  },
})
```

```bash tab="cURL"
curl -G 'http://localhost:9000/store/cms/tag' \
  -d 'fields=name' \
  -d 'posts[id][$exists]=true' \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "documents": [
    {
      "id": "cnttag_01JD8R2B",
      "name": "Coffee"
    }
  ],
  "count": 1,
  "limit": 20,
  "offset": 0
}
```

The object takes these keys:

- **`id`** takes `{ $exists: true }` only, which any published related document matches.
- **A filterable field of the related collection** takes what it takes at the top level, such as `posts[featured]=true`. A key of ids of a `manyToMany` of the related collection is not one of them.
- **`$and`** and **`$or`** take an array of objects with the same keys.

```ts tab="JS SDK"
// the posts whose author is featured, or that have a featured tag
const { documents } = await sdk.client.fetch<{
  documents: { id: string }[]
}>("/store/cms/post", {
  query: {
    $or: [
      {
        author: {
          featured: true,
        },
      },
      {
        tags: {
          featured: true,
        },
      },
    ],
  },
})
```

```bash tab="cURL"
curl -G 'http://localhost:9000/store/cms/post' \
  -d '$or[0][author][featured]=true' \
  -d '$or[1][tags][featured]=true' \
  -H "x-publishable-api-key: pk_..."
```

What to know about a relation filter:

- **Only published related documents count.** A draft, an unpublished, or a deleted one does not, and `mostra_status` or `deleted_at` in the object is dropped.
- **A document counts once,** however many of its related documents match, and so does `count`.
- **Unknown keys are dropped.** A key the object does not take, such as a field that is not filterable, is dropped without an error.
- **A key of ids beside the relation.** `tag_ids=cnttag_01JD8R2B&tags[featured]=true` applies both, so the post needs that tag and a featured tag.
- **One level.** The object takes the fields of the related collection, not its relations.
- **A relation to a collection with `store: false`** is not a parameter, and answers `400`.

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

A [singleton](./collections.md#singletons) is read through this route, with `limit=1`. Its document is `documents[0]`, absent until the document is first saved. A list leaves areas out by default, so name a singleton's areas in `fields`, such as `fields=title,questions`.

**Path parameters**

- **`collection`** (string) - The collection's `slug`.

**Query parameters**

- **`fields`** (string, optional) - The fields to answer, as [Select fields](#select-fields) explains. Default: the columns of the document and every public field, or the collection's `store.list.defaults`.
- **`limit`** (number, optional) - Documents per page, from 1 to 100, and at most 50 when `fields` selects an area. Default: `20`, or the collection's `store.list.defaultLimit`.
- **`offset`** (number, optional) - Documents to skip. Default: `0`.
- **`order`** (string, optional) - A public column to sort by, with `-` in front for descending order, such as `order=title`. Default: `-mostra_published_at`.
- **a filterable field** (optional) - Lists the documents whose field matches, as [Filters](#filters) explains.
  - **`boolean`** - `true` or `false`.
  - **`date`** - A date, an array of dates, or an object of [operators](#operators): `$eq`, `$ne`, `$in`, `$nin`, `$gt`, `$gte`, `$lt`, and `$lte`.
  - **any other kind** - A value, or an array of values that matches any of them.
- **`$and`** (array of objects, optional) - Lists the documents that match every object. Each object takes the filterable fields and the relations, as the [section on combining filters](#and-and-or) explains.
- **`$or`** (array of objects, optional) - Lists the documents that match any object. Each object takes the same keys as in `$and`.
- **a relation's name** (object, optional) - Lists the documents with a published related document that matches, as [Relation filters](#relation-filters) explains.
  - **`id`** (object) - `{ $exists: true }` only.
  - **a filterable field of the related collection** - As at the top level.
  - **`$and`**, **`$or`** (array of objects) - Objects with the same keys.

**Header parameters**

- **`x-publishable-api-key`** (string) - Your [publishable API key](#publishable-api-key).

**Responses**

`200`

- **`documents`** (array of objects) - The page of documents, each as [Get a document](#get-a-document) shows it, without its areas unless `fields` names one.
- **`count`** (number) - The published documents that match the filters, across all pages.
- **`limit`** (number) - The documents per page.
- **`offset`** (number) - The documents skipped.

`400`

- A `limit` over 100, with `Use a limit of at most 100`.
- A `limit` over 50 while `fields` selects an area.
- An `order` that names a `richtext` field, an area, a hidden field, or anything that is not a column.
- A `boolean` filter value other than `true` or `false`, or an empty filter value.
- Any other key, such as a filter on a field that is not filterable, `mostra_status`, or `deleted_at`.
- An operator on a field that is not a `date`, such as `featured[$ne]=true`.
- A `date` value that is not ISO 8601, or an operator a date does not take, such as `$like`.
- An `$and` or `$or` that is not an array.
- In a relation filter, `$exists` with a value other than `true`, or an operator on `id` other than `$exists`.
- A missing or invalid publishable API key, or a `fields` path deeper than the relations limit.

`404`

- An unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.

`500`

- A config that breaks a rule, as [Config errors](./getting-started.md#config-errors) explains.

**Example**

```ts tab="JS SDK"
const { documents, count } = await sdk.client.fetch<{
  documents: { id: string; [field: string]: unknown }[]
  count: number
}>("/store/cms/page", {
  query: {
    fields: "title,slug,cover",
    featured: true,
    order: "title",
    limit: 12,
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page" \
  -d "featured=true" \
  -d "order=title" \
  -d "limit=12" \
  -d "fields=title,slug,cover" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "documents": [
    {
      "id": "cntpage_01JD8Q0Z4V7K",
      "title": "About us",
      "slug": "about-us",
      "cover": null
    }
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

- **`collection`** (string) - The collection's `slug`.
- **`id`** (string) - The document's id.

**Query parameters**

- **`fields`** (string, optional) - The fields to answer, as [Select fields](#select-fields) explains. Default: the columns of the document, every public field and area, or the collection's `store.retrieve.defaults`.

**Header parameters**

- **`x-publishable-api-key`** (string) - Your [publishable API key](#publishable-api-key).

**Responses**

`200`

- **`document`** (object) - The published document.
  - **`id`** (string) - Its id, whatever `fields` selects.
  - **`mostra_status`** (string) - Always `published`.
  - **`mostra_published_at`**, **`updated_at`** (string) - When it was first published, and last updated, as ISO text.
  - **`metadata`** (object or `null`) - Whole, when the model has a `metadata` column, and `null` when it is empty.
  - **`mostra_created_by`**, **`mostra_updated_by`** (string or `null`) - Only when `fields` names them, as [Authorship](#authorship) explains.
  - **each public field** - Under its name. A date comes as ISO text, and a list as an array. A `select` or a `combobox` comes as the stored value. A `richtext` field comes as an object, in [the plugin's rich text format](./rich-text/rendering.md#rich-text-format).
  - **each `relationship` field** (string, array of strings, or `null`) - The id of the related document, or a list of ids. Name the relation in `fields` to get the documents too, as [Related documents](#related-documents) explains.
  - **each media field** (object, array of objects, or `null`) - The media record in place of the stored value, or a list of records, as [Media](./media/index.md#media-records) explains.
  - **each area** (array of objects) - The area's blocks in their order. Each block carries `id`, `mostra_block_type`, its public fields, and its own areas, nested to any depth. A block of a type its area no longer allows is left out, and the server logs a warning with its id.

Any field can be `null`, a required one too. In a collection without drafts, a save checks only the sections it changes. The document goes live even when a required field of another section is empty. Handle each field as one that may be empty, or have every save check the whole document, as [Validation scopes](./validation.md#validation-scopes) explains.

A document never answers what the plugin keeps for its own bookkeeping: `created_at`, `deleted_at`, and a block's place in its area. Pass every stored link through `sanitizeUrl` before you render it, as [Rendering links](./text-and-links.md#rendering-links) explains.

`400`

- A missing or invalid publishable API key, or a `fields` path deeper than the relations limit.

`404`

- A document that is not published, deleted, or unknown, with `Document "<id>" was not found in collection "<slug>"`.
- An unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.

`500`

- A config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{
  document: { id: string; [field: string]: unknown }
}>("/store/cms/page/cntpage_01JD8Q0Z4V7K")
```

```bash tab="cURL"
curl "http://localhost:9000/store/cms/page/cntpage_01JD8Q0Z4V7K" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "document": {
    "id": "cntpage_01JD8Q0Z4V7K",
    "mostra_status": "published",
    "mostra_published_at": "2026-11-20T10:00:00.000Z",
    "updated_at": "2026-11-21T08:30:00.000Z",
    "metadata": null,
    "title": "About us",
    "slug": "about-us",
    "featured": true,
    "cover": {
      "id": "team-01JD8Q2W.png",
      "url": "https://cdn.example.com/team-01JD8Q2W.png"
    },
    "author_id": "cntauth_01JD8P9X2M",
    "sections": [
      {
        "id": "cnthero_01JD8Q5B",
        "mostra_block_type": "hero",
        "heading": "Who we are",
        "image": {
          "id": "hero-01JD8Q5C.jpg",
          "url": "https://cdn.example.com/hero-01JD8Q5C.jpg"
        }
      },
      {
        "id": "cntgrid_01JD8Q6D",
        "mostra_block_type": "grid",
        "items": [
          {
            "id": "cntitem_01JD8Q6E",
            "mostra_block_type": "grid_item",
            "title": "Since 1998"
          }
        ]
      }
    ]
  }
}
```

### Get a document by slug

`GET /store/cms/:collection/slug/:slug`

Returns one published document by the value of the collection's [slug field](./text-and-links.md#slugs). Workflow: `getPublishedCmsDocumentWorkflow`.

**Path parameters**

- **`collection`** (string) - The collection's `slug`.
- **`slug`** (string) - The document's slug.

**Query parameters**

- **`fields`** (string, optional) - The fields to answer, as [Select fields](#select-fields) explains. Default: as for [Get a document](#get-a-document).

**Header parameters**

- **`x-publishable-api-key`** (string) - Your [publishable API key](#publishable-api-key).

**Responses**

`200`

- **`document`** (object) - The published document, as [Get a document](#get-a-document) describes it.

`400`

- A missing or invalid publishable API key, or a `fields` path deeper than the relations limit.

`404`

- A document that is not published, deleted, or unknown, with `Document with slug "<slug>" was not found in collection "<slug>"`.
- A collection without a slug field, with `Collection "<slug>" has no slug field`.
- An unknown collection, or one with `store: false`, with `Collection "<slug>" was not found`.

`500`

- A config that breaks a rule.

**Example**

```ts tab="JS SDK"
const { document } = await sdk.client.fetch<{
  document: { id: string; [field: string]: unknown }
}>("/store/cms/page/slug/about-us", {
  query: {
    fields: "title,sections.hero.heading",
  },
})
```

```bash tab="cURL"
curl -G "http://localhost:9000/store/cms/page/slug/about-us" \
  -d "fields=title,sections.hero.heading" \
  -H "x-publishable-api-key: pk_..."
```

```json tab="Result"
{
  "document": {
    "id": "cntpage_01JD8Q0Z4V7K",
    "title": "About us",
    "sections": [
      {
        "id": "cnthero_01JD8Q5B",
        "mostra_block_type": "hero",
        "heading": "Who we are"
      }
    ]
  }
}
```
