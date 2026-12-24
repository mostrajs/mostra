# Models

This page explains what the plugin expects of the data models in your content module. It covers what each model needs, the module, table names, the columns the plugin writes, reserved names, ids, content columns, `metadata`, unique values, and migrations. [Relationships](./relationships.md) covers relations between collections. [Blocks and areas](./blocks.md) explains blocks and areas, and [Fields](./fields.md) explains the config of a field.

## Model requirements

The plugin needs the columns and relations below. If a model lacks one of them, the plugin [refuses the config](./getting-started.md#config-errors).

| Model | Columns | Helper | What else it needs | Details |
|---|---|---|---|---|
| A collection | `mostra_status`, `mostra_published_at`, `mostra_created_by`, `mostra_updated_by` | `collectionColumns()` | - | [Collection models](#collection-models) |
| A collection with areas | The columns of a collection | `collectionColumns()` | A `hasMany` named `mostra_areas` that cascades deletes | [Collections with areas](./blocks.md#collections-with-areas) |
| A block type | `mostra_rank` | `blockColumns()` | A `belongsTo` named `mostra_area` | [Block types](./blocks.md#block-types) |
| The area model, only when you use blocks | `mostra_name`, `mostra_parent_id` | `areaColumns()` | Its relations to collections and block types, and a check on the owner columns | [Area model checks](./blocks.md#area-model-checks) |

Each of these models also needs an `id` with a prefix of its own, as [Id prefixes](#id-prefixes) explains.

> [!NOTE]
> The columns are required. The helpers are optional. A helper adds the columns of one kind of model, and you can write the same columns by hand instead. The plugin checks the columns, not how you wrote them.

### Column helpers

`@mostrajs/cms` exports the three helpers. You spread a helper into the model, beside your own columns:

```ts
// src/modules/content/models/content-tag.ts
import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "@mostrajs/cms"

export const ContentTag = model.define("content_tag", {
  id: model.id({ prefix: "cnttag" }).primaryKey(),
  name: model.text().searchable().nullable(),
  // mostra_status, mostra_published_at,
  // mostra_created_by, mostra_updated_by
  ...collectionColumns(),
})
```

- **What a helper adds** - only the columns in the table above.
- **What stays in your model** - the `id`, the relations, the cascades, the checks, and the indexes. They name your own models and prefixes.
- **Switching between a helper and columns by hand** - the columns are the same, so the database does not change.

### Your own columns

You choose all other columns. `title`, `slug`, and `metadata` in the examples are not required. [Content columns](#content-columns) explains the rules for columns of your own.

## Module and service

Your content lives in a Medusa module of your own. The plugin adds no tables for your content. You define every data model with Medusa's DML, and the plugin reads and writes the models through your module's service. The service extends the plugin's `MostraService`, in place of Medusa's `MedusaService`.

> [!NOTE]
> [Data Model Properties](https://docs.medusajs.com/learn/fundamentals/data-models/properties) and [Service Factory](https://docs.medusajs.com/learn/fundamentals/modules/service-factory) in Medusa's docs explain the DML and the service. This page covers only what the plugin asks of them.

The `module` option of the config names that module. Your module's service must hold every model that the config registers, so that one service writes a whole document:

- each collection's model
- each block type's model
- the area model

```ts
// src/modules/content/index.ts
import { Module } from "@medusajs/framework/utils"
import { MostraService } from "@mostrajs/cms"
import { ContentCategory } from "./models/content-category"
import { ContentPage } from "./models/content-page"

class ContentModuleService extends MostraService({
  ContentPage,
  ContentCategory,
}) {}

export const CONTENT_MODULE = "content"

export default Module(CONTENT_MODULE, {
  service: ContentModuleService,
})
```

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { CONTENT_MODULE } from "../modules/content"

export const cmsConfig = defineConfig({
  module: CONTENT_MODULE,
  collections: [/* ... */],
})
```

> [!NOTE]
> Keep each model file directly in your module's `models/` folder, as [Data Models](https://docs.medusajs.com/learn/fundamentals/data-models) in Medusa's docs shows. A model in a subfolder stops Medusa with `Entity '...' was not discovered`.

### `MostraService`

`MostraService(models)` takes the same models as `MedusaService` and returns a class with the same generated methods and types. Your own methods and any code that calls the service work as before.

The class changes one thing. When the Store API reads [related documents](./store-api.md#related-documents), it passes the plugin's part of a Query context. Each generated `list` and `listAndCount` method turns it into conditions of the same read. So a draft related document is left out in that read. Every other read reaches Medusa's generated method unchanged: the Admin's, a write's, and your own.

> [!WARNING]
> If your service extends `MedusaService`, every Store API read that names a relation in `fields`, such as `fields=+tags.name`, answers `500` with `unknown_error`. The server log shows `Trying to query by not existing property <Model>.context`. A read without a relation in `fields` still works, so the error shows only on those requests.

### Service keys

Each key of `MostraService({ ... })` must be the DML name of the model in PascalCase. For example, `model.define("content_page", ...)` takes the key `ContentPage`. The plugin calls the methods that Medusa [generates](https://docs.medusajs.com/learn/fundamentals/modules/service-factory) from that name, such as `createContentPages`.

> [!WARNING]
> If the service holds a model under another key, the service still starts. The first read or write of that model then fails.

## Table names

Name your tables as you like. The examples in these docs start with `content_`, which keeps content apart from Medusa's own tables. The plugin does not ask for a prefix.

A table name cannot start with `mostra_`, as [Reserved names](#reserved-names) explains. The plugin keeps its own tables under that prefix, such as `mostra_cms_version`, which holds versions.

### Table name errors

When a collection, a block type, or the area model has a table that starts with `mostra_`, Medusa does not start. The error names the model:

```text
The CMS config is invalid: collection "page": the table "mostra_page" of MostraPage starts with "mostra_", a prefix that belongs to Mostra. Give the table a name of your own
```

The plugin checks the name that Medusa gives the table in the database. So `model.define("MostraPage", ...)` fails too, because its table is `mostra_page`.

## Collection models

The model of a collection holds the content columns of its documents and four columns that the plugin writes itself. `collectionColumns()` adds the four. To write them by hand instead, use the DML in the table:

| Column | DML | What the plugin writes |
|---|---|---|
| `mostra_status` | `model.enum(["draft", "published"]).default("draft")` | `draft` or `published`, as you publish and unpublish the document |
| `mostra_published_at` | `model.dateTime().nullable()` | When the document was last published, or `null` while it is unpublished |
| `mostra_created_by` | `model.text().nullable()` | The id of the admin user who created the document |
| `mostra_updated_by` | `model.text().nullable()` | The id of the admin user who last saved the document |

What to know about these columns:

- **Every collection has them, with drafts or without.** In a collection without drafts, the plugin writes each document as `published` right away.
- **They are not fields.** If you list one of them in `fields`, the plugin refuses the config.
- **All four are required, with the types above.** If a column is missing or has another type, the plugin refuses the config with an error such as `collection "page": needs a "mostra_status" enum column`.
- **The enum must hold exactly `draft` and `published`.** Otherwise the error is `collection "page": "mostra_status" must be an enum of draft and published`.

```ts
// src/modules/content/models/content-page.ts
import { model } from "@medusajs/framework/utils"
import { collectionColumns } from "@mostrajs/cms"
import { ContentCategory } from "./content-category"

export const ContentPage = model
  .define("content_page", {
    id: model.id({ prefix: "cntpage" }).primaryKey(),
    title: model.text().searchable().nullable(),
    slug: model.text().nullable(),
    seo_title: model.text().nullable(),
    metadata: model.json().nullable(),
    category: model
      .belongsTo(() => ContentCategory, { mappedBy: "pages" })
      .nullable(),
    // mostra_status, mostra_published_at,
    // mostra_created_by, mostra_updated_by
    ...collectionColumns(),
  })
  .indexes([
    {
      name: "IDX_content_page_slug_unique",
      on: ["slug"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
```

The model of a block type has a column of its own instead, `mostra_rank`. The area model has `mostra_name` and `mostra_parent_id`. [Blocks and areas](./blocks.md) explains both.

## Reserved names

Every name that starts with `mostra_` belongs to Mostra. The plugin's columns and relations in your models have this prefix, and so do the keys it adds to documents and blocks in the APIs. A later version can add more such names. Your own names never meet them, as long as none of yours starts with `mostra_`.

The rule covers:

- **Tables** of your content models
- **Columns and relations** of your content models
- **Areas** in the config

A name without the prefix is yours, apart from Medusa's own columns and the [metadata](#metadata) column. A collection can have a field named `status`, and a block type can have one named `rank` or `block_type`.

> [!WARNING]
> Do not write the `mostra_` columns from your own code. The plugin cannot stop a write through your module's service. Such a write can publish a document without a version, or put a block in the wrong place. Use the [workflows](./workflows.md) instead.

### Names in your models

| Model | Names |
|---|---|
| A collection | `mostra_status`, `mostra_published_at`, `mostra_created_by`, `mostra_updated_by`, and the relation `mostra_areas` |
| A block type | `mostra_rank`, and the relation `mostra_area` with its column `mostra_area_id` |
| The area model | `mostra_name`, `mostra_parent_id` |

### Names in requests and answers

The APIs use the names of the columns. They also use these keys, which are not columns:

| Key | Where | What it holds |
|---|---|---|
| `mostra_block_type` | A block, in every API and in a stored version | The slug of the block type |
| `mostra_allowed` | A block, in the Admin API | `false` when its area no longer takes the block type. Otherwise the block has no such key |
| `mostra_has_unpublished_changes` | A document, in the Admin API | Whether a draft waits to be published |
| `mostra_published_version` | A document in a list, in the Admin API | The number of the version that is live |
| `mostra_base_version` | The body of a save, a publish, a discard, and a restore, in the Admin API | The number of the version you edited |

### Reserved name errors

The plugin refuses a `mostra_` name that it does not use on that kind of model:

```text
collection "page": "mostra_color" of ContentPage starts with "mostra_", a prefix that belongs to Mostra. Give it a name of your own
```

An area in the config gets the same kind of error: `area "mostra_sections" starts with "mostra_", a prefix that belongs to Mostra. Give it a name of your own`. [Table name errors](#table-name-errors) shows the error of a table.

## Id prefixes

Every model that the config registers needs an id with a [prefix](https://docs.medusajs.com/resources/references/data-model/property-types/id), such as `model.id({ prefix: "cntpage" })`. No two of these models may share a prefix. This covers the model of each collection, the model of each block type, and the area model.

The plugin generates the id of each new row from the prefix, before it writes the row. So the plugin knows the id of a new block before it writes the areas of that block.

### Prefix errors

- **A model has no prefix** - the plugin refuses the config.
- **Two registered models use the same prefix** - the plugin refuses the config, and the error names both models.

## Content columns

Every column that you list in the `fields` of the config is a field of the form. Make these columns [nullable](https://docs.medusajs.com/learn/fundamentals/data-models/properties):

- An editor saves a draft before it is complete.
- An editor adds a block before filling in its fields.

So the database must accept an empty value. The config decides whether a field must be filled, in the Zod schemas of the field, as [Required fields](./fields.md#required-fields) explains.

### Required columns

A column that is not nullable needs a value in every document. Where the value comes from depends on whether the config lists the column.

**A column the config lists** gets its value from the config. A `.default()` in the model does not count, because the plugin never uses it for a field. The field needs one of these:

- a [default value](./fields.md#default-values) in `defaultValue`, which a new document starts with
- a `serverValidation` that refuses `null`, such as `z.string()`, so the editor has to fill the field in

A `boolean` field needs neither, because its empty value is `false`.

**A column the config does not list** needs a `.default()` in the model.

### Required column errors

The plugin refuses the config in these cases:

- The config does not list the column, and the model gives it no default: `"<column>" is required by its column, so the config must list it in fields`.
- The field has neither key: `"<column>" is required by its column, so its field needs a "defaultValue", or a "serverValidation" that refuses an empty value`.
- The same for a field that takes no `defaultValue`, such as a `slug`: `"<column>" is required by its column, so its field's "serverValidation" must refuse an empty value`.

A [singleton](./collections.md#singleton-errors) edited in more than one place has a stricter rule, because its first save writes the row from one section alone.

> [!NOTE]
> You can keep `.default()` in a model. It still fills the rows that exist when a migration adds the column, and the rows your own code writes through your module's service.

### Column types

The `type` of a field must fit its column, as the table in [Field types](./fields.md#field-types) lists.

### Other columns

- **A column that the config does not list is not a field.** The Admin does not show it, and the Store API leaves it out. The plugin refuses a save that sends it. Your own code can still write it through your module's service.
- **`.searchable()`** on a text column turns on search in the collection's table in the Admin. The search uses Medusa's [free-text search](https://docs.medusajs.com/learn/fundamentals/data-models/properties). A `richtext` field cannot sit on a searchable column, because search would then match the JSON that the field stores.
- **A `json` column is not a field.** `metadata` is the only `json` column the plugin knows. Any other `json` column stays yours.
- **`created_at`, `updated_at`, and `deleted_at`** are Medusa's own columns, added to every model. None of them can be a field.

## `metadata`

The model of a collection may have a `metadata` column, as Medusa's own models do:

```ts
// src/modules/content/models/content-page.ts
// ...
metadata: model.json().nullable(),
// ...
```

What to know about it:

- **It is never a field.** No config lists it, and the plugin refuses a save that sends it.
- **Your own code writes it** through your module's service.
- **The Store API returns the whole `metadata` of a document**, or `null` when it is empty.
- **If the `metadata` column is not `json`**, the plugin refuses the config.

Use `metadata` for values that say how a document is shown, not what it says. Keep content in columns, where a field validates it and an editor edits it in the Admin.

## Unique values

The plugin treats a column as unique when a unique index covers that column alone. Either of these declares such an index:

- `.unique()` on the property
- an [index](https://docs.medusajs.com/learn/fundamentals/data-models/indexes) in `.indexes()` with `unique: true` over that one column

Before the plugin saves a document, it reads the values that the other live documents already hold.

**Taken values**

- **Another live document holds the value** - the plugin refuses the save and shows `"<value>" is used by another document` at the field, with the status `422`.
- **Two requests save the same value at once** - both pass the read, but the unique index still guards the column. The second save fails with the database error, as a `400`.

**Unique values in the Admin**

The create and edit forms check a unique field once the editor pauses typing:

- **A slug that the form filled in** changes to its first free variant: `-2`, `-3`, and so on.
- **A value that the editor typed** blocks saving, and the form offers that free variant.

**Live documents and drafts**

A document is live until it is deleted, and a draft counts as live. When a document is deleted, its values are free at once. Limit the index to live rows with `where: "deleted_at IS NULL"`, as in the example above. The database and the plugin then agree on which values are taken.

In a collection with drafts, the edits to a published document wait in its draft version. So the plugin checks their unique values when the document is published.

> [!NOTE]
> Only the database guards a unique index over several columns. The plugin does not read such an index before it saves a document.

## Migrations

The plugin creates no tables for your models and generates no migrations for them. After you add or change a model, generate the migration of your module and run it, as [Migrations](https://docs.medusajs.com/learn/fundamentals/data-models/write-migration) in Medusa's docs explains:

```bash
npx medusa db:generate content
npx medusa db:migrate
```

The first time it runs, `db:migrate` also creates the plugin's own table, `mostra_cms_version`, which holds versions. After you upgrade the plugin, run `db:migrate` again, because a new version can change that table.

A new version can also change the columns of a [helper](#column-helpers). Your models change with it, so its release note asks you to run `db:generate` and `db:migrate`.

### Checking a migration

Read each generated migration before you run it:

- **An index declared with `where` that you changed** - `db:generate` compares such an index by its name. If you change its `where`, `on`, or `unique` and keep the name, the change reaches the snapshot but not the migration. Drop and recreate the index in the migration yourself, or give the index a new name.
- **A column that becomes required, or gains a unique index** - the rows already stored must fit the new rule before the migration runs.

## Checklist

Each kind of content below lists what changes in the model and in the config. After each change to a model, run the migrations.

| To add | In the model | In the config |
|---|---|---|
| A collection | Add a new model with an id prefix of its own and `...collectionColumns()`. Add the model to your module's service. | Add an entry to `collections`, with `admin.sections`. |
| A collection with blocks | Add the model as for a collection, plus `mostra_areas: model.hasMany(...)` to the area model and `.cascades({ delete: ["mostra_areas"] })`. On the area model, add a nullable `belongsTo` back to the collection. Its foreign key is the owner column. Name the owner column in the check of the area model, and add a unique index on the owner column and `mostra_name`. | Add `areas` to the entry, each area naming its block types, and place each area in a section. |
| A relation | Add a nullable `belongsTo` on the model that points, and a `hasMany` on its target, as [Model relations](./relationships.md#model-relations) explains. | Add a `relationship` field on the foreign key, such as `category_id`, with `relationTo`. |
| A relation of several documents | Add a `manyToMany` on both models, with `mappedBy` on both sides, as [Several documents](./relationships.md#several-documents) explains. Your migration creates the pivot table. | Add a `relationship` field on its key of ids, such as `tag_ids`, with `relationTo`. |
| A block type | Add a new model with an id prefix, `...blockColumns()`, and `mostra_area: model.belongsTo(...)` to the area model. On the area model, add a `hasMany` to the new model and list it in `.cascades()`. | Add an entry to `blocks`, and add its slug to the `blocks` of each area that takes the block type. |
| Areas in a block | The model of the block needs no change. On the area model, add the unique index on `mostra_parent_id` and `mostra_name`. You add this index only once. | Add `areas` to the block, each area naming its block types. |
| A media field | Add a nullable `model.text()` for one file, or a `model.array()` for several. | Add a field of `type: FieldType.MEDIA` with `stores`, and `multiple: true` on an array. Set `media.provider` once per config. |

[Blocks and areas](./blocks.md) explains the area model and the block types, and [Media](./media/index.md) explains media providers.
