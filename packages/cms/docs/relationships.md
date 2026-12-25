# Relationships

This page covers the `relationship` field, which points at one document or at several, from the model to the Admin and the Store API. [Fields](./fields.md) covers the config every field shares.

A `relationship` field points at a document of another collection in your config, or of the same collection. The field sits on the foreign key of a `belongsTo` in your model:

- The field key is the name of that column, `<relation>_id`.
- `relationTo` names the collection under which the target model of the relation is registered.

A field that holds several documents sits on a `manyToMany` instead, as [Several documents](#several-documents) explains.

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
// homepage_of: model.hasMany(() => PageSettings, {
//   mappedBy: "homepage",
// }),
```

```ts
// src/cms/config.ts, in the page_settings collection, with FieldType from "@mostrajs/cms"
fields: {
  homepage_id: {
    type: FieldType.RELATIONSHIP,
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
import { collectionColumns } from "@mostrajs/cms"
import { ContentPage } from "./content-page"

export const ContentCategory = model.define("content_category", {
  id: model.id({ prefix: "cntcat" }).primaryKey(),
  name: model.text().searchable().nullable(),
  pages: model.hasMany(() => ContentPage, { mappedBy: "category" }),
  // mostra_status, mostra_published_at,
  // mostra_created_by, mostra_updated_by
  ...collectionColumns(),
})
```

On the page, the `belongsTo` named `category` adds the column `category_id`. The config lists that column as a `relationship` field with `relationTo: "category"`. The sections below explain the field, how the plugin checks the id whenever a document is saved, and which configs the plugin refuses.

What to know about relations in the model:

- **Make the `belongsTo` nullable**, as content columns are, so a draft can leave it empty.
- **Keep the `hasMany` out of the target's `.cascades()`.** A cascade would delete the pages along with their category.
- **When a model has two relations to one target, or a relation to itself, name each in `mappedBy`.** Otherwise DML gives both relations the same name.
- **A relationship field sits on a collection.** A block holds no relationship field. Give the model of a block type no relation other than its `mostra_area`.

## Several documents

A field holds several documents when it sits on a `manyToMany`. A blog post with tags is an example. Define the relation on both models, with `mappedBy` on both sides:

```ts
// src/modules/content/models/content-post.ts
tags: model.manyToMany(() => ContentTag, { mappedBy: "posts" }),

// src/modules/content/models/content-tag.ts
posts: model.manyToMany(() => ContentPost, { mappedBy: "tags" }),
```

Medusa keeps the relation in a pivot table, which your migration creates. [Manage Relationships](https://docs.medusajs.com/learn/fundamentals/data-models/manage-relationships#manage-many-to-many-relationship) in Medusa's docs explains it.

The field key is the singular of the relation's name with `_ids`. The relation `tags` gives `tag_ids`, and `relatedTags` gives `related_tag_ids`:

```ts
// src/cms/config.ts, in the post collection, with FieldType from "@mostrajs/cms"
fields: {
  tag_ids: {
    type: FieldType.RELATIONSHIP,
    relationTo: "tag",
    label: "Tags",
  },
},
```

What to know about a field of several documents:

- **It holds a list of ids.** A save replaces the whole list, and `[]` or `null` removes every document. The server refuses an id that is in the list twice.
- **It keeps no order.** The Admin and the Store API return the ids sorted.
- **It is no column of your table.** The documents table cannot show it, and neither `useAsTitle` nor a table's `defaultSort` can name it. The Store API's `fields` and `defaults` can.
- **A draft keeps its own list.** Saving a draft of a published document changes only the draft. The published list changes when you publish the draft.

## Relationship errors

The plugin refuses the config when it finds any of these:

- a relationship field that is not on the foreign key of a `belongsTo` or the key of ids of a `manyToMany`
- a relationship field with no `relationTo`
- a `relationTo` that names a block, or a slug that is not a collection
- a `relationTo` that names a collection whose model is not the target of the relation
- a field of another type on a foreign key or on a key of ids
- a key of ids in the documents table or in `useAsTitle`
- a required `belongsTo` with no relationship field, because no write could fill it
- a relationship field in a block

## Stored value

On a `belongsTo`, the field holds the id of the target. When the relation is nullable and the field is empty, the field holds `null`. The server refuses an empty text. On a `manyToMany`, the field holds a list of ids, as [Several documents](#several-documents) explains.

Each of these refuses an id that names no live document of the `relationTo` collection, and shows the error at the field. In a list, each such id gets its own error:

- creating a document
- saving a document
- publishing a document
- restoring a version
- the live validation in the Admin

A draft of the target counts as a live document, so an editor can pick it. To allow only published targets, list only those in your hook, and refuse a draft in a `validate` hook, described in [Events and hooks](./events-and-hooks.md#validate-hook).

## Relationships in the Admin

- **With a hook.** With `options: { hook }`, the field shows the combobox of that hook, as in [Writing a hook](./options/hooks.md#writing-a-hook). On a `manyToMany`, the combobox takes several documents. Register a hook that lists the documents of the target collection. It can read them from your own route or from the plugin's [document list](./admin-api.md#list-documents). The [built-in hooks](./options/hooks.md#built-in-hooks) list Medusa's data, not documents, so a relationship cannot name one.
- **Without a hook.** The field is a text input for the id. On a `manyToMany`, it is a list of ids, one chip each. Either way, the server checks the value as a relation.
- **The target's title.** A read-only view and a table column show the `useAsTitle` field of the target. Without that field, they show the id. An id that no longer names a document shows as `<id> (not found)`.

## Deleted targets

The plugin lets you delete or unpublish a document that other documents point at, and leaves their keys as they are. Deleting is a soft delete, so the foreign key rule of the database never runs. The next write that still holds the id is refused at the field until the id is changed.

A `manyToMany` list leaves a deleted document out of every read, the Store API's cached answers included. Its row in the pivot table stays.

To keep a document in use from being deleted or unpublished, refuse both in a `validate` hook. To find what points at the document, use either of these:

- **`listCmsReferencesWorkflow`**, from `@mostrajs/cms/workflows`
- **The Admin route** `GET /admin/cms/collections/:collection/documents/:id/references`

Both return the live rows of any collection that point at the document, leaving out the document itself. [Admin API](./admin-api.md#list-references) shows the route's answer.

## Relationships in the Store API

The Store API returns the id as stored, under the field key. A `manyToMany` field returns its list of ids, sorted. The id of a related document that is not published stays in the answer, so treat an id that the storefront cannot read as missing.

A storefront reads a relation in three ways:

- **The related documents in the same answer.** `fields=+tags.name` answers each post with its published tags, and `fields=+posts.title` each tag with its published posts. Your service extends `MostraService`, and your middleware allows each path, as [Related documents](./store-api.md#related-documents) explains.
- **A filter on the field's ids.** With `store: { filterable: true }`, `?tag_ids=tag_1` lists the documents related to that tag, and `?tag_ids[]=tag_1&tag_ids[]=tag_2` those related to either. `$and[0][tag_ids]=tag_1&$and[1][tag_ids]=tag_2` lists those related to both. A filter keeps its parameter when the field moves from an array column to a `manyToMany`.
- **A filter on the related documents.** Each relation to a collection of the Store API takes an object, with no config. `?posts[id][$exists]=true` lists the tags that have a published post, and `?author[featured]=true` the posts of a featured author. [Relation filters](./store-api.md#relation-filters) lists the keys the object takes.

Each of them counts only published related documents. A relation without a `relationship` field works too, such as `posts` on a tag, the other side of the posts' `tags`.
