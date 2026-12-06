# Collections

This page explains a collection's config and singletons, which hold one-of-a-kind content. [Drafts and versions](./drafts.md) covers publishing and history, and [Models](./models.md) lists the columns a collection's model needs. [Forms](./forms.md) and [Pages and tables](./admin.md) cover how the Admin lays a collection out.

## Config keys

A collection is one entry of the config's `collections`. These are its keys, with the page that explains each:

| Key | What it does | More |
|---|---|---|
| `slug` | The collection's name in the API and the Admin, in snake_case: `/store/cms/<slug>` | [Store API](./store-api.md) |
| `model` | The DML model in your module that holds the collection's documents | [Models](./models.md) |
| `labels` | `{ singular, plural }`, the names the Admin shows, each a text or a translation | [Translations](./translations.md) |
| `fields` | The model's columns that the form edits, each with its type and rules | [Fields](./fields.md) |
| `serverValidation`, `serverPublishValidation` | Rules that check several fields together, at every save or when a document is published | [Validation](./validation.md) |
| `drafts` | `true` turns drafts and versions on, and without it the collection is live | [Drafts and versions](./drafts.md) |
| `singleton` | `true` keeps the collection to one document | [Singletons](#singletons) |
| `store` | `false` keeps the collection out of the Store API, and an object sets the collection's list and retrieve routes | [Store config](#store-config) |
| `areas` | The areas of blocks that a document holds | [Blocks](./blocks.md) |
| `admin.sections` | The form's sections, each field and area in one of them | [Forms](./forms.md#sections) |
| `admin.useAsTitle` | The field that titles a document | [Pages and tables](./admin.md#tables) |
| `admin.table` | The columns, order, page size, and filters of the collection's table | [Pages and tables](./admin.md#tables) |
| `admin.edit` | Where a row is edited: `"page"` (the default) or `"drawer"` | [Pages and tables](./admin.md#editing-a-row) |
| `admin.actions` | The buttons in the header of the collection's table | [Pages and tables](./admin.md#routes) |
| `admin.description` | The description the table shows under its heading | [Pages and tables](./admin.md#routes) |

Two keys at the config's root act on collections too:

- **`admin.routes`** places each collection on a page of the Admin, as [Pages and tables](./admin.md#routes) explains.
- **`versions.maxPerDocument`** caps the history, as [Drafts and versions](./drafts.md#version-limit) explains.

> [!NOTE]
> The plugin checks the config against your models the first time something calls the CMS, and refuses it at the first rule it breaks. [Config errors](./getting-started.md#config-errors) explains what you see then.

## Live or with drafts

A collection is live by default: a document is published when you create it, and every change you save goes live at once. `drafts: true` adds drafts, publishing, and a history of versions. [Drafts and versions](./drafts.md) explains both.

## Store config

Every collection is in the Store API unless you keep it out. `store` takes `false` or an object, `CollectionStoreConfig`. The object follows Medusa's own `QueryConfig`, as `listProductQueryConfig` and `retrieveProductQueryConfig` do for products. It shapes what the [Store API](./store-api.md) answers:

```ts
import type { QueryConfig } from "@medusajs/framework/types"

// exported from @mostrajs/cms
type CollectionStoreConfig = {
  list?: Pick<QueryConfig<unknown>, "defaults" | "defaultLimit" | "storeRelationsLimit">
  retrieve?: Pick<QueryConfig<unknown>, "defaults" | "storeRelationsLimit">
}
```

| Option | Type | Default | Description |
|---|---|---|---|
| `store` | `false` or `CollectionStoreConfig` | in the Store API | `false` keeps the collection out, and its routes answer `404` as for a collection that does not exist. |
| `list.defaults` | `string[]` | every public column | The fields a list answers when the request has no `fields`, from public fields and columns only, never an area. |
| `list.defaultLimit` | `number` | `20` | The page size of the list when the request has no `limit`, from 1 to 100. |
| `list.storeRelationsLimit` | `number` | your project's `http.storeRelationsLimit` | The relations limit of the list route. |
| `retrieve.defaults` | `string[]` | every public column and area | The fields the id and slug routes answer when the request has no `fields`. |
| `retrieve.storeRelationsLimit` | `number` | your project's `http.storeRelationsLimit` | The relations limit of the id and slug routes. |

> [!NOTE]
> There is no `allowed` key. The plugin derives what a client may select from the config: every public field, the columns of the document, and the paths into its areas.

```ts
{
  slug: "page",
  model: ContentPage,
  drafts: true,
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    sections: [{ key: "page", fields: ["title", "slug", "featured", "internal_note", "cover"] }],
  },
  store: {
    // a list answers cards: no metadata, no dates
    list: { defaults: ["id", "title", "slug", "cover"], defaultLimit: 12 },
    // one page may select block paths five levels deep
    retrieve: { storeRelationsLimit: 5 },
  },
  fields: {
    title: { type: "text", label: "Title", serverPublishValidation: z.string() },
    slug: { type: "slug", label: "Slug", from: "title", serverPublishValidation: z.string() },
    featured: { type: "boolean", label: "Featured", store: { filterable: true } },
    internal_note: { type: "textarea", label: "Internal note", store: { hidden: true } },
    cover: { type: "media", label: "Cover", stores: "id" },
  },
}
```

```ts
// an Admin-only collection
{
  slug: "redirect",
  model: ContentRedirect,
  store: false,
  // ...
}
```

### Store config errors

The plugin refuses the config when:

- A `defaults` entry is not a public field: `store.list.defaults names "internal_note", which is not a public field`. For the id and slug routes, the message starts with `store.retrieve.defaults`.
- The defaults of a list include an area: `store.list.defaults names the area "<name>", and a list carries no areas by default`.
- A `defaultLimit` is outside 1 to 100: `store.list.defaultLimit must be a whole number from 1 to 100`.

## Singletons

A collection with `singleton: true` holds one document, such as settings or a footer, and that document cannot be deleted. A singleton has no drafts, as every save goes live at once, and no areas. The plugin refuses the config if it has either ([Singleton errors](#singleton-errors)). Each section of a singleton needs a `label`, which titles the section's card and drawer.

```ts
{
  slug: "page_settings",
  model: PageSettings,
  singleton: true,
  labels: { singular: "Page settings", plural: "Page settings" },
  admin: {
    sections: [{ key: "homepage", label: "Homepage", fields: ["homepage_default_id"] }],
  },
}
```

### Singletons in the Admin

The Admin shows a singleton's sections on the page of its route:

- **A card per section.** Each card has **Edit**, which opens a drawer that saves only that section's fields.
- **Created on the first save.** The document exists once an editor saves it for the first time.
- **No `admin.edit` or `admin.table`.** A singleton takes neither, as editors edit its sections from their cards.

Your storefront reads a singleton through the list route, as [Store API](./store-api.md#list-documents) shows.

### Your own cards

Your own cards on a route's page are widgets in the route's zones. Their `data` carries each singleton's document, as [Widgets](./admin.md#widgets) explains.

### Singleton errors

The plugin refuses a singleton in these cases:

- **A singleton with `drafts: true`**, as every save of a singleton goes live at once: `a singleton takes no "drafts: true", as its page shows no status, publish actions, or version history`.
- **A singleton with `areas`**: `a singleton cannot have areas`.
- **A singleton with `admin.edit` or `admin.table`**: `a singleton takes no admin "edit" or "table", as its sections are edited from their cards`.
- **A singleton with `admin.actions`**: `a singleton takes no admin "actions", as its page has no header`.
- **A singleton's section without a `label`**: `a singleton's admin section [<index>] needs a "label", which titles its card and its drawer`.
