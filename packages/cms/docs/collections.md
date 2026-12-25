# Collections

This page explains a collection's config and singletons, which hold one-of-a-kind content. [Drafts and versions](./drafts.md) covers publishing and history, and [Models](./models.md) lists the columns a collection's model needs. [Forms](./forms.md) and [Pages and tables](./admin.md) cover how the Admin lays a collection out.

## Config keys

A collection is one entry of the config's `collections`. These are its keys, with the page that explains each:

- **`slug`** (string) - The collection's name in the API and the Admin, in snake_case: `/store/cms/<slug>`. See [Store API](./store-api.md).
- **`model`** (DML model) - The DML model in your module that holds the collection's documents. See [Models](./models.md).
- **`labels`** (object) - `{ singular, plural }`, the names the Admin shows, each a text or a translation. See [Translations](./translations.md).
- **`fields`** (`Record<string, FieldConfig>`, optional) - The model's columns that the form edits, each with its type and rules. See [Fields](./fields.md).
- **`serverValidation`**, **`serverPublishValidation`** (Zod object, optional) - Rules that check several fields together, at every save or when a document is published. See [Validation](./validation.md).
- **`validationScope`** (`ValidationScopeMode`, optional) - What a save checks together: each section, with `ValidationScopeMode.SECTION`, or the whole document, with `ValidationScopeMode.DOCUMENT`. See [Validation scopes](./validation.md#validation-scopes). Default: `ValidationScopeMode.SECTION`.
- **`drafts`** (boolean, optional) - `true` turns drafts and versions on, and without it the collection is live. See [Drafts and versions](./drafts.md).
- **`singleton`** (true, optional) - `true` keeps the collection to one document. See [Singletons](#singletons).
- **`store`** (false or CollectionStoreConfig, optional) - `false` keeps the collection out of the Store API, and an object sets the collection's list and retrieve routes. See [Store config](#store-config).
- **`areas`** (`Record<string, AreaConfig>`, optional) - The areas of blocks that a document holds. See [Blocks](./blocks.md).
- **`admin.sections`** (LayoutSectionConfig[]) - The form's sections, each field and area in one of them. See [Sections](./forms.md#sections).
- **`admin.useAsTitle`** (string, optional) - The field that titles a document. See [Tables](./admin.md#tables).
- **`admin.table`** (TableConfig, optional) - The columns, order, page size, and filters of the collection's table. See [Tables](./admin.md#tables).
- **`admin.edit`** (`EditMode`, optional) - Where a document is edited: `EditMode.PAGE` or `EditMode.DRAWER`. See [Editing a row](./admin.md#editing-a-row) and [Section editing](#section-editing). Default: `EditMode.PAGE` for a list and `EditMode.DRAWER` for a singleton.
- **`admin.actions`** (CollectionAction[], optional) - The buttons in the header of the collection's table. See [Routes](./admin.md#routes).
- **`admin.description`** (ConfigText, optional) - The description the table shows under its heading. See [Routes](./admin.md#routes).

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
  list?: Pick<
    QueryConfig<unknown>,
    "defaults" | "defaultLimit" | "storeRelationsLimit"
  >
  retrieve?: Pick<
    QueryConfig<unknown>,
    "defaults" | "storeRelationsLimit"
  >
}
```

- **`store`** (false or CollectionStoreConfig, optional) - `false` keeps the collection out, and its routes answer `404` as for a collection that does not exist. Without it, the collection is in the Store API.
- **`list.defaults`** (string[], optional) - The fields a list answers when the request has no `fields`, from public fields and columns only, never an area. Default: every public column.
- **`list.defaultLimit`** (number, optional) - The page size of the list when the request has no `limit`, from 1 to 100. Default: `20`.
- **`list.storeRelationsLimit`** (number, optional) - The relations limit of the list route. Default: your project's `http.storeRelationsLimit`.
- **`retrieve.defaults`** (string[], optional) - The fields the id and slug routes answer when the request has no `fields`. Default: every public column and area.
- **`retrieve.storeRelationsLimit`** (number, optional) - The relations limit of the id and slug routes. Default: your project's `http.storeRelationsLimit`.

> [!NOTE]
> There is no `allowed` key. The plugin derives what a client may select from the config: every public field, the columns of the document, and the paths into its areas. The paths of [related documents](./store-api.md#related-documents) come from your middleware.

```ts
// with FieldType and MediaReference from "@mostrajs/cms"
{
  slug: "page",
  model: ContentPage,
  drafts: true,
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    sections: [
      {
        key: "page",
        fields: [
          "title",
          "slug",
          "featured",
          "internal_note",
          "cover",
        ],
      },
    ],
  },
  store: {
    // a list answers cards: no metadata, no dates
    list: {
      defaults: ["id", "title", "slug", "cover"],
      defaultLimit: 12,
    },
    // one page may select block paths five levels deep
    retrieve: { storeRelationsLimit: 5 },
  },
  fields: {
    title: {
      type: FieldType.TEXT,
      label: "Title",
      serverPublishValidation: z.string(),
    },
    slug: {
      type: FieldType.SLUG,
      label: "Slug",
      from: "title",
      serverPublishValidation: z.string(),
    },
    featured: {
      type: FieldType.BOOLEAN,
      label: "Featured",
      store: { filterable: true },
    },
    internal_note: {
      type: FieldType.TEXTAREA,
      label: "Internal note",
      store: { hidden: true },
    },
    cover: { type: FieldType.MEDIA, label: "Cover", stores: MediaReference.ID },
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

A collection with `singleton: true` holds one document, such as settings or a footer, and that document cannot be deleted. A singleton has no drafts, as every save goes live at once. Each section of a singleton needs a `label`, which titles the section's card and form.

```ts
{
  slug: "page_settings",
  model: PageSettings,
  singleton: true,
  labels: { singular: "Page settings", plural: "Page settings" },
  admin: {
    sections: [
      {
        key: "homepage",
        label: "Homepage",
        fields: ["homepage_default_id"],
      },
    ],
  },
}
```

### Singletons in the Admin

The Admin shows a singleton's sections on the page of its route:

- **A card per section.** The card shows the section's values, and the number of blocks in each of its areas. **Edit** opens the section in a drawer or on a page, as [Section editing](#section-editing) explains.
- **Incomplete** shows on a card while a required field of its section is empty, or while an area holds fewer blocks than its `minRows`.
- **Created on the first save.** The document exists once an editor saves it for the first time. Until then, a card shows the [default values](./fields.md#default-values) of its fields.
- **One section at a time.** A required field blocks only the save of its own section. Editors can fill in the sections in any order. [Validation scopes](./validation.md#validation-scopes) explains how to change that.

If a colleague makes the first save while your form is open, the server refuses yours with `This collection holds one document, which already exists. Edit it instead.` What you typed stays in the form. On a page, **Reload** opens the stored document. In a drawer, the next **Save** updates it.

Your storefront reads a singleton through the list route, as [Store API](./store-api.md#list-documents) shows.

### Section editing

`admin.edit` sets where the sections of a singleton are edited, and a section's own `edit` overrides it:

```ts
// src/cms/config.ts, in collections, with EditMode from "@mostrajs/cms"
{
  slug: "product_page",
  model: ProductPageSettings,
  singleton: true,
  labels: { singular: "Product page", plural: "Product page" },
  admin: {
    sections: [
      // opens in a drawer
      {
        key: "shipping",
        label: "Shipping and returns",
        fields: ["shipping_returns"],
      },
      // opens on a page of its own
      {
        key: "care",
        label: "Care guide",
        fields: ["care_guide"],
        edit: EditMode.PAGE,
      },
      // has areas, so it opens on a page of its own with nothing set
      { key: "faq", label: "FAQ", fields: [], areas: ["questions"] },
    ],
  },
  // ...fields, areas
}
```

| Section | With `admin.edit: EditMode.DRAWER` (the default) | With `admin.edit: EditMode.PAGE` |
|---|---|---|
| Without `edit` | Its drawer, or a page of its own when it has areas | The singleton's page, shared with the other sections without `edit` |
| `edit: EditMode.DRAWER` | Its drawer. Refused when it has areas | Its drawer. Refused when it has areas |
| `edit: EditMode.PAGE` | A page of its own | A page of its own |

- **A drawer or a page of its own** saves that section alone.
- **The singleton's page** shows its sections together, with one **Save**. Use it for content that editors fill in as a whole, such as a legal page.

[Page addresses](./admin.md#page-addresses) lists the address of each page.

> [!NOTE]
> A section's `key` is part of its address in the Admin. Once your own links use a key, keep it. You can change the `label` at any time.

### Areas in a singleton

A singleton can hold [areas](./blocks.md), as any collection does. Its model and the area model need the same relations, as [Areas on a second collection](./blocks.md#areas-on-a-second-collection) shows. A section with areas opens on a page, because a drawer has no blocks.

The editor can add blocks before the first save, which creates the document together with its blocks.

### Your own cards

Your own cards on a route's page are widgets in the route's zones. Their `data` carries each singleton's document, as [Widgets](./admin.md#widgets) explains.

### Singleton errors

The plugin refuses a singleton in these cases:

- **A singleton with `drafts: true`**, as every save of a singleton goes live at once: `a singleton takes no "drafts: true", as its page shows no status, publish actions, or version history`.
- **A singleton with `admin.table`**: `a singleton takes no admin "table", as it has no table`.
- **A singleton with `admin.actions`**: `a singleton takes no admin "actions", as it has no table`.
- **A singleton's section without a `label`**: `a singleton's admin section [<index>] needs a "label", which titles the section`.
- **A section with areas and `edit: EditMode.DRAWER`**: `admin section [<index>] has areas, so it takes no "edit" "drawer", as a drawer has no blocks`.
- **A section `key` that does not fit an address**: `admin section key "<key>" takes lowercase letters, digits, "_" and "-" only, as it is part of an address`.
- **A column that cannot be empty, in a singleton edited in more than one place**: `"<field>" is required by its column, which blocks the first save of every other section. Make the column nullable and keep the field's "serverValidation"`. A field with a [default value](./fields.md#default-values) does not cause it.

[Validation scope errors](./validation.md#validation-scope-errors) and [Model rule errors](./validation.md#model-rule-errors) list the errors of `validationScope` and of rules, which a singleton can cause too.
