# Blocks and areas

This page explains how a document holds page-builder content: ordered lists of blocks in named areas, where a block can hold areas of its own. It covers the data models, the config, and how a save writes areas. [Blocks](./user-guide/blocks.md) in the user guide shows how an editor works with them. The columns every model needs are in [Models](./models.md), and a block's fields in [Fields](./fields.md).

## Concepts

- **An area** is a named, ordered list of blocks, such as a page's `sections` or a grid's `items`.
- **A block** is a row of a block type, such as a hero or a grid, with its own fields. A block type can hold its own areas, so blocks nest.
- **The area model** ties blocks to documents. Each block type is a data model of your module, and the area model is one more.

The Store API serves each area under its name, as a list of its blocks in order, as [Get a document](./store-api.md#get-a-document) shows.

For example, a page holds a hero and a grid in its `sections`, and the grid holds two items. The area model keeps one row per area:

| `content_area.id` | `page_id` | `mostra_parent_id` | `mostra_name` | The area |
|---|---|---|---|---|
| `area_1` | `page_1` | `null` | `sections` | The page's own area |
| `area_2` | `page_1` | `grid_1` | `items` | An area of the block `grid_1` |

Each block is a row in the table of its block type. The `mostra_area_id` column names the area the block sits in, and `mostra_rank` orders the blocks within one area:

| Table | `id` | `mostra_area_id` | `mostra_rank` |
|---|---|---|---|
| `content_hero` | `hero_1` | `area_1` | `0` |
| `content_grid` | `grid_1` | `area_1` | `1` |
| `content_grid_item` | `item_1` | `area_2` | `0` |
| `content_grid_item` | `item_2` | `area_2` | `1` |

The page shows the hero, then the grid, and the grid shows its two items in order.

Every area row has two columns that place it:

- **`page_id`** - the owner column, which points at the document however deep the area is nested
- **`mostra_parent_id`** - the block the area sits in, or `null` for the document's own areas

> [!NOTE]
> The config does not name the area model. The plugin finds it as the target of each collection's `mostra_areas` relation and each block type's `mostra_area` relation. The plugin refuses a config whose relations point at two different models.

## Area model

One area model serves every collection with areas and every block type. It uses Medusa's [relationships and cascades](https://docs.medusajs.com/learn/fundamentals/data-models/relationships), [check constraints](https://docs.medusajs.com/learn/fundamentals/data-models/check-constraints), and [indexes](https://docs.medusajs.com/learn/fundamentals/data-models/indexes):

```ts
// src/modules/content/models/content-area.ts
import { model } from "@medusajs/framework/utils"
import { areaColumns } from "@mostrajs/cms"
import { ContentGrid } from "./content-grid"
import { ContentGridItem } from "./content-grid-item"
import { ContentHero } from "./content-hero"
import { ContentPage } from "./content-page"

export const ContentArea = model
  .define("content_area", {
    id: model.id({ prefix: "cntarea" }).primaryKey(),
    // mostra_name, mostra_parent_id
    ...areaColumns(),
    page: model
      .belongsTo(() => ContentPage, { mappedBy: "mostra_areas" })
      .nullable(),
    heroes: model.hasMany(() => ContentHero, {
      mappedBy: "mostra_area",
    }),
    grids: model.hasMany(() => ContentGrid, {
      mappedBy: "mostra_area",
    }),
    grid_items: model.hasMany(() => ContentGridItem, {
      mappedBy: "mostra_area",
    }),
  })
  .cascades({ delete: ["heroes", "grids", "grid_items"] })
  .checks([
    {
      name: "CHK_content_area_owner",
      expression: "num_nonnulls(page_id) = 1",
    },
  ])
  .indexes([
    {
      name: "IDX_content_area_page_id_name_unique",
      on: ["page_id", "mostra_name"],
      unique: true,
      where:
        "page_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
    },
    {
      name: "IDX_content_area_parent_id_name_unique",
      on: ["mostra_parent_id", "mostra_name"],
      unique: true,
      where: "mostra_parent_id IS NOT NULL AND deleted_at IS NULL",
    },
  ])
```

`areaColumns()` adds the two columns that the plugin writes on every area row. The id, the relations, the cascades, the check, and the indexes are yours to write, because they name your own models. To write the columns by hand instead, use this DML:

| Column | DML |
|---|---|
| `mostra_name` | `model.text()` |
| `mostra_parent_id` | `model.text().nullable()` |

### Area model checks

When it reads the config, the plugin checks these parts of the area model. The table says what each part is for:

| Part | Why |
|---|---|
| `mostra_name`, a text column | The name of the area, which the plugin writes. |
| `mostra_parent_id`, a nullable text column | The block the area sits in, or `null` for a document's own area. The plugin writes the value. `mostra_parent_id` is a plain column, not a relation. |
| A nullable `belongsTo` to each collection with areas | The foreign key of this relation, here `page_id`, is the owner column. The plugin fills it on every area row of the document, nested ones included. You choose the relation's name. |
| A check naming each owner column | The check keeps every area row tied to exactly one document. If several collections have areas, the check names all their owner columns. |
| A `hasMany` to each block type, in `.cascades()` | The plugin follows this relation to read the blocks, and deleting an area row deletes the blocks in it. You choose the relation's name. |

**Unique indexes**

The plugin does not check the two unique indexes, but they keep the data sound:

- **`IDX_content_area_page_id_name_unique`** - a document holds one area row per area name.
- **`IDX_content_area_parent_id_name_unique`** - a block holds one area row per area of its own.

> [!WARNING]
> Keep `mostra_parent_id IS NULL` in the index on the owner column. The area rows of a block carry the document's id too. Without that condition, they would collide with the document's own areas.

## Collections with areas

A collection's model holds its areas through a `hasMany` named exactly `mostra_areas`. The model also cascades its deletes to them:

```ts
// src/modules/content/models/content-page.ts
import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "@mostrajs/cms"
import { ContentArea } from "./content-area"

export const ContentPage = model
  .define("content_page", {
    id: model.id({ prefix: "cntpage" }).primaryKey(),
    title: model.text().searchable().nullable(),
    slug: model.text().nullable(),
    mostra_areas: model.hasMany(() => ContentArea, {
      mappedBy: "page",
    }),
    // mostra_status, mostra_published_at,
    // mostra_created_by, mostra_updated_by
    ...collectionColumns(),
  })
  .cascades({ delete: ["mostra_areas"] })
```

`collectionColumns()` does not add `mostra_areas` or the cascade, because only a collection with areas needs them.

### Collection config

The collection's config lists its areas under `areas`, each with a `label` and the `blocks` it takes. You place each area in one of the collection's `admin.sections`, where it shows after the section's fields:

```ts
// src/cms/config.ts, in collections, with FieldType from "@mostrajs/cms"
{
  slug: "page",
  model: ContentPage,
  drafts: true,
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    sections: [
      { key: "page", label: "Page", fields: ["title", "slug"] },
      {
        key: "content",
        label: "Content",
        fields: [],
        areas: ["sections"],
      },
    ],
  },
  fields: {
    title: {
      type: FieldType.TEXT,
      label: "Title",
      serverValidation: z.string(),
    },
    slug: { type: FieldType.SLUG, label: "Slug", from: "title" },
  },
  areas: {
    sections: { label: "Sections", blocks: ["hero", "grid"] },
  },
}
```

The layout of the sections is explained in [Forms](./forms.md#sections).

### Area keys

An area, typed as `AreaConfig`, takes these keys:

- **`label`** (ConfigText) - The heading of the area in the Admin, as a text or a translation.
- **`blocks`** (string[]) - The slugs of the block types the area takes, each one from the config's `blocks`.
- **`minRows`** (number, optional) - The fewest blocks the area must hold when the document is published, or publishing fails with `Add at least <n> blocks` (`block` when `<n>` is 1). A whole number from 1, no larger than `maxRows`.
- **`maxRows`** (number, optional) - The most blocks the area may hold when the document is published, or publishing fails with `Keep at most <n> blocks` (`block` when `<n>` is 1). A whole number from 1.

The plugin checks `minRows` and `maxRows` when a document is published, so a draft may hold fewer or more blocks. In a collection without drafts, every save publishes the document, so it checks the areas it changes.

### Areas on a second collection

The area model holds the areas of every collection, [singletons](./collections.md#areas-in-a-singleton) included. For a second collection with areas, add three things to the area model:

- a nullable `belongsTo` of its own to the collection
- the collection's owner column in the check
- an index of its own for the collection

```ts
// src/modules/content/models/content-area.ts
post: model
  .belongsTo(() => ContentPost, { mappedBy: "mostra_areas" })
  .nullable(),
// ...
.checks([
  {
    name: "CHK_content_area_owner",
    expression: "num_nonnulls(page_id, post_id) = 1",
  },
])
// and in .indexes([...]):
{
  name: "IDX_content_area_post_id_name_unique",
  on: ["post_id", "mostra_name"],
  unique: true,
  where:
    "post_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL",
},
```

The `ContentPost` model then gets its own `mostra_areas: model.hasMany(() => ContentArea, { mappedBy: "post" })` and `.cascades({ delete: ["mostra_areas"] })`.

## Block types

A block type is a data model of your module. The plugin needs three things from it:

- **An id** with its own prefix.
- **A `belongsTo` named exactly `mostra_area`** to the area model. Medusa adds its column, `mostra_area_id`.
- **A `mostra_rank` number column** for the block's position in its area. `blockColumns()` adds it, and the plugin writes it.

```ts
// src/modules/content/models/content-hero.ts
import { model } from "@medusajs/framework/utils"
import { blockColumns } from "@mostrajs/cms"
import { ContentArea } from "./content-area"

export const ContentHero = model
  .define("content_hero", {
    id: model.id({ prefix: "cnthero" }).primaryKey(),
    title: model.text().nullable(),
    image: model.text().nullable(),
    mostra_area: model.belongsTo(() => ContentArea, {
      mappedBy: "heroes",
    }),
    // mostra_rank
    ...blockColumns(),
  })
  .indexes([
    {
      name: "IDX_content_hero_area_id_rank",
      on: ["mostra_area_id", "mostra_rank"],
      where: "deleted_at IS NULL",
    },
  ])
```

You write `ContentGrid` and `ContentGridItem` the same way. Each has its own prefix (`cntgrid` and `cntgitem`), its content columns, `mostra_area`, and `blockColumns()`.

- **The relation `mostra_area`** is yours to write, because it names your area model. `blockColumns()` does not add it.
- **`mostra_rank` by hand** is `model.number().default(0)`.
- **The index on `mostra_area_id` and `mostra_rank`** is yours to add. It serves the reads that order the blocks of an area.
- **The area model** needs a `hasMany` to the block type, listed in the area model's `.cascades()`.
- **Your module's service** holds the block type's model like any other model.

### Block type config

The config lists each block type under `blocks`, at the root of the config:

```ts
// src/cms/config.ts, at the config's root, with FieldType from "@mostrajs/cms"
blocks: [
  {
    slug: "hero",
    model: ContentHero,
    labels: { singular: "Hero", plural: "Heroes" },
    fields: {
      title: {
        type: FieldType.TEXT,
        label: "Title",
        serverPublishValidation: z.string(),
      },
      image: { type: FieldType.TEXT, label: "Image URL" },
    },
  },
],
```

A block type, typed as `BlockConfig`, takes these keys of its own:

- **`slug`** (string) - The block's `mostra_block_type`, the name the Admin and the Store API use for it.
- **`fields`** (`Record<string, FieldConfig>`, optional) - The block's fields, configured like the fields of a collection.
- **`admin.sections`** (LayoutBlockSectionConfig[], optional) - The sections of the block's card in the Admin, described below the list and in [Sections](./forms.md#sections).
- **`areas`** (`Record<string, AreaConfig>`, optional) - The block's own areas, described in [Nested areas](#nested-areas).

A block's content columns are nullable, as a collection's are, because an editor adds a block before filling in its fields. A block holds no `relationship` field, because a relation points from a document.

In the Admin, a block's card can divide the block's fields into `admin.sections`, each with a `label` and the `fields` it shows. A field outside every section shows before the sections, so a small block needs no sections. A section of a block takes no `key`, `position`, or `areas`.

## Nested areas

A block type holds its own areas through `areas` in its config. Each area takes the same keys as an area of a collection:

```ts
// src/cms/config.ts, in blocks, with FieldType from "@mostrajs/cms"
{
  slug: "grid",
  model: ContentGrid,
  labels: { singular: "Grid", plural: "Grids" },
  fields: { title: { type: FieldType.TEXT, label: "Title" } },
  areas: {
    items: {
      label: "Items",
      blocks: ["grid_item", "hero"],
      minRows: 1,
      maxRows: 6,
    },
  },
},
{
  slug: "grid_item",
  model: ContentGridItem,
  labels: { singular: "Grid item", plural: "Grid items" },
  admin: {
    sections: [{ label: "Item", fields: ["label", "value"] }],
  },
  fields: {
    label: { type: FieldType.TEXT, label: "Label" },
    value: { type: FieldType.TEXT, label: "Value" },
  },
},
```

The block's model gets no relation for these areas. Each one is an area row whose `mostra_parent_id` is the block's id, so the block's model stays as it is. Add the unique index on `mostra_parent_id` and `mostra_name` to the area model once, as shown in [Area model](#area-model).

> [!WARNING]
> Do not add a relation from a block to its area rows. The area model already cascades to the block, so a cascade back would make a loop. Medusa refuses every soft delete of models that cascade in a loop.

### Nesting depth

A block type can take itself, directly or through another type, such as a grid inside a grid item. `maxDepth`, at the root of the config, limits how deep areas nest:

- **`maxDepth`** (number, optional) - How many levels of areas a document can nest. Default: `4`.

A document's own areas are the first level. The areas of a block in them are the second level, and so on.

```ts
// src/cms/config.ts
export const cmsConfig = defineConfig({
  module: "content",
  collections: [/* ... */],
  blocks: [/* ... */],
  maxDepth: 3,
})
```

At the last level of nesting:

- a block shows no areas in the Admin
- saving refuses any block past that level, with `Blocks cannot be nested this deep`
- the Store API reads no deeper

## Saving areas

Editors add, move, and remove blocks on the document's page, and save them with the document. Your own code saves areas through the [Admin API](./admin-api.md#create-a-document) or the [workflows](./workflows.md). Either way:

- **Only the areas sent change.** Nothing is written until the document is saved. An area the save leaves out is kept as stored, and the Admin sends only the areas the editor changed. The blocks' order is written as `mostra_rank`.
- **Drafts.** If the collection has drafts, the block changes of a published document wait in its draft version. They reach the rows the Store API serves when the document is published.
- **New documents.** A list's create form holds only the fields, so a new document gets its blocks after it is created. The first save of a singleton can already hold blocks.
- **New blocks.** A field that a new block leaves out gets its [default value](./fields.md#default-values), also in a stored document.
- **Removed block types.** When you remove a block type from an area's `blocks`, the blocks of that type stay in place, and an editor can only remove them. The Store API leaves them out.

When you save a document through the [Admin API](./admin-api.md#create-a-document) or the [workflows](./workflows.md), send each area under its name. The area is a list of blocks, in their order. Each block has this shape:

```ts
{
  id?: string
  mostra_block_type: string
  // ...its fields, by name
  // ...its own areas, by name, each a list of blocks
}
```

For the page above, the document you save may hold:

```json
{
  "title": "About us",
  "sections": [
    {
      "id": "cnthero_01JD8Q5B",
      "mostra_block_type": "hero",
      "title": "Who we are"
    },
    {
      "mostra_block_type": "grid",
      "title": "Numbers",
      "items": [
        {
          "mostra_block_type": "grid_item",
          "label": "Founded",
          "value": "1998"
        }
      ]
    }
  ]
}
```

To match the blocks of the body with the stored ones, the plugin compares ids, never values:

- **A block with the id of a stored block** of the document is updated, at any depth. The block may move to another area of the same document.
- **A block without a known id** is created, with an id built from the prefix of its model.
- **A stored block the area no longer carries** is deleted, with everything it held.
- **An area the body leaves out** is kept as stored. An area the body holds is replaced whole.

> [!NOTE]
> A block of a type its area no longer takes is accepted only as `{ id, mostra_block_type }`, with the id the block has in that area. Sent that way, the block stays in place.

### Save errors

The plugin reports each error at the block's path in the document:

- **A block of a type its area does not take** fails with `This block type is not allowed here`, unless it is a stored block of that area with its stored type.
- **A block id the body holds more than once**, at any depth, fails at each repeat with `This block is sent more than once`. A new block, sent without an id, is never a repeat.

## Block and area errors

Two relations the plugin follows have fixed names: `mostra_areas` on a collection's model and `mostra_area` on a block type's model. You name the relations of the area model as you like.

The plugin refuses the config in these cases, and the message names the model or the config entry at fault:

- a collection with `areas` whose model has no `hasMany` named `mostra_areas`, or does not cascade its deletes to it
- a block type whose model has no `belongsTo` named `mostra_area`, or no `mostra_rank` number column
- an area model without a text `mostra_name`, or without a nullable text `mostra_parent_id`
- an area model without a nullable `belongsTo` to each collection with areas
- an area model without a check naming each owner column
- an area model without a cascading `hasMany` to each block type
- an area named after a column of the model that holds it, because the Store API returns areas beside the columns
- an area whose name starts with `mostra_`, as [Reserved names](./models.md#reserved-names) explains
- an area that names a block type the config does not have
- an area's `minRows` or `maxRows` that is not a whole number from 1, with `area "<name>" takes <key> as a positive whole number`
- an area whose `minRows` is larger than its `maxRows`, with `area "<name>" takes a minRows no larger than its maxRows`
- a block type's areas written under `repeaters`, the earlier name of the key, with `"repeaters" is now "areas"`
- a list with areas that is edited in a drawer, or a singleton's section with areas and `edit: EditMode.DRAWER`, because a drawer has no blocks

## Deleting

Deleting a document soft-deletes the document's row, and the cascades carry the delete further:

- **The collection's `mostra_areas`** carry the delete to every area row of the document, nested ones included, because each area row holds the owner column.
- **The area model's `hasMany` relations** carry the delete to every block in those areas.

When you save an area without one of its stored blocks, the plugin soft-deletes that block with everything it held. That includes the block's area rows and their blocks, at any depth. The plugin does this itself, because no cascade leads from a block to its areas.
