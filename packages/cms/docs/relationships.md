# Relationships

This page covers the `relationship` field, which points at another document, from the model to the Admin and the Store API. [Fields](./fields.md) covers the config every field shares.

A `relationship` field points at a document of another collection in your config, or of the same collection. The field sits on the foreign key of a `belongsTo` in your model:

- The field key is the name of that column, `<relation>_id`.
- `relationTo` names the collection under which the target model of the relation is registered.

```ts
// src/modules/content/models/page-settings.ts
export const PageSettings = model.define("page_settings", {
  id: model.id({ prefix: "pgset" }).primaryKey(),
  homepage: model
    .belongsTo(() => ContentPage, { mappedBy: "homepage_of" })
    .nullable(),
  // ...the columns every collection's model carries
})

// on ContentPage, the other side, which a belongsTo needs:
// homepage_of: model.hasMany(() => PageSettings, { mappedBy: "homepage" }),
```

```ts
// src/cms/config.ts, in the page_settings collection
fields: {
  homepage_id: {
    type: "relationship",
    relationTo: "page",
    label: "Homepage",
    options: { hook: "pages" },
  },
},
```

[Model relations](#model-relations) shows what the models need.

## Model relations

A document points at a document of another collection, or of its own collection, through a `belongsTo` on its model. DML also needs the other side, a `hasMany` on the target model, with `mappedBy` on both sides, as [Data Model Relationships](https://docs.medusajs.com/learn/fundamentals/data-models/relationships) in Medusa's docs explains:

```ts
// src/modules/content/models/content-category.ts
import { model } from "@medusajs/framework/utils"
import { ContentPage } from "./content-page"

export const ContentCategory = model.define("content_category", {
  id: model.id({ prefix: "cntcat" }).primaryKey(),
  name: model.text().searchable().nullable(),
  pages: model.hasMany(() => ContentPage, { mappedBy: "category" }),
  status: model.enum(["draft", "published"]).default("draft"),
  published_at: model.dateTime().nullable(),
  created_by: model.text().nullable(),
  updated_by: model.text().nullable(),
})
```

On the page, the `belongsTo` named `category` adds the column `category_id`. The config lists that column as a `relationship` field with `relationTo: "category"`. The sections below explain the field, how the plugin checks the id whenever a document is saved, and which configs the plugin refuses.

What to know about relations in the model:

- **Make the `belongsTo` nullable**, as content columns are, so a draft can leave it empty.
- **Keep the `hasMany` out of the target's `.cascades()`.** A cascade would delete the pages along with their category.
- **When a model has two relations to one target, or a relation to itself, name each in `mappedBy`.** Otherwise DML gives both relations the same name.
- **A relationship field sits on a collection.** A block holds no relationship field. Give the model of a block type no relation other than its `area`.

## Relationship errors

The plugin refuses the config when it finds any of these:

- a relationship field that is not on the foreign key of a `belongsTo`
- a relationship field with no `relationTo`
- a `relationTo` that names a block, or a slug that is not a collection
- a `relationTo` that names a collection whose model is not the target of the relation
- a field of another type on a foreign key
- a required `belongsTo` with no relationship field, because no write could fill it
- a relationship field in a block

## Stored value

The field holds the id of the target. When the relation is nullable and the field is empty, the field holds `null`. The server refuses an empty text. A field holds one document only.

Each of these refuses an id that names no live document of the `relationTo` collection, and shows the error at the field:

- creating a document
- saving a document
- publishing a document
- restoring a version
- the live validation in the Admin

A draft of the target counts as a live document, so an editor can pick it. To allow only published targets, list only those in your hook, and refuse a draft in a [`validate` hook](./events-and-hooks.md#validate-hook).

## Relationships in the Admin

- **With a hook.** With `options: { hook }`, the field shows the combobox of that hook, as in [Options from a hook](./options/index.md#options-from-a-hook). Register a hook that lists the documents of the target collection. It can read them from your own route or from the plugin's [document list](./admin-api.md#list-documents). The [built-in hooks](./options/built-in-hooks.md) list Medusa's data, not documents, so a relationship cannot name one.
- **Without a hook.** The field is a text input for the id. Either way, the server checks the value as a relation.
- **The target's title.** A read-only view and a table column show the `useAsTitle` field of the target. Without that field, they show the id. An id that no longer names a document shows as `<id> (not found)`.

## Deleted targets

The plugin lets you delete or unpublish a document that other documents point at, and leaves their keys as they are. Deleting is a soft delete, so the foreign key rule of the database never runs. The next write that still holds the id is refused at the field until the id is changed.

To keep a document in use from being deleted or unpublished, refuse both in a `validate` hook. To find what points at the document, use either of these:

- **`listCmsReferencesWorkflow`**, from `@mostrajs/cms/workflows`
- **The Admin route** `GET /admin/cms/collections/:collection/documents/:id/references`

Both return the live rows of any collection that point at the document, leaving out the document itself. [Admin API](./admin-api.md#list-references) shows the route's answer.

## Relationships in the Store API

The Store API returns the id as stored, under the field key. Your storefront reads the target from the store route of the target collection. That route serves only published documents, so treat a target that the storefront cannot read as missing.
