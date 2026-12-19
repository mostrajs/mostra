# Relations Between Collections

**Date:** 2026-11-22
**Status:** done
**Task:** MOS-31
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md) (D9, D21),
[sub-collections-and-documents](./2026-11-04-sub-collections-and-documents.md) (its Phase 5),
[sub-singletons](./2026-11-18-sub-singletons.md) (its Phase 3),
[sub-admin-building-blocks](./2026-11-22-sub-admin-building-blocks.md),
[sub-store-query-flow](../2026-12-19-sub-store-query-flow.md) (this sub-spec's Phase 4b)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-11-22-sub-relations.md`

## TLDR

A collection's field may point at a document of another registered collection: a `relationship` field
on a `belongsTo`'s foreign key, `{ type: "relationship", relationTo: "page", label }`. The server checks
at every write that the id names a live document of the target, and answers which documents point at a
given one. What to do about them at an unpublish or a delete is the host's: it blocks through a
`validate` hook of [sub-workflow-hooks](./2026-11-22-sub-workflow-hooks.md) (user, 2026-11-22). The
first host's homepage settings are its proof: its hook keeps a page in use as a homepage from
vanishing. The server comes first; the plugin's own picker and titles wait for
[sub-admin-building-blocks](./2026-11-22-sub-admin-building-blocks.md), and meanwhile a
host's options hook draws the field. Phase 3 adds `manyToMany`, which a blog's categories and tags
need, under a key of ids such as `tag_ids`. Phase 4a lets a store list filter by a field or a list of ids.
Phase 4b, the relations of the Store API, moved to
[sub-store-query-flow](../2026-12-19-sub-store-query-flow.md) when this sub-spec closed, and Phase 2, the
plugin's picker, to the main spec's Implementation Order (user, 2026-12-18). Takes over 5a, 5c and 5d of
`sub-collections-and-documents` (user, 2026-11-22).

## Problem

The first host stores its homepages as page ids in text columns, picked through its own `pages` options
hook (`apps/backend/src/admin/cms/use-page-options.ts`): nothing checks that an id names a page, and an
editor can unpublish or delete a page in use as a homepage, leaving the storefront a dead id. A blog's
categories and tags (main spec D9) need the same relation, which the plugin does not have, and nothing
can tell what points at a document.

## Current State and Evidence

- No relation is a field. `describeModel` keeps a relation's name, type, target and `nullable`
  (`src/lib/model/describe-model.ts:54-64`), not its foreign key. The key is no column of the DML schema:
  Medusa adds it when it builds the entity, named `options.foreignKeyName` or `camelToSnakeCase` of
  `<name>Id` (`@medusajs/utils` `dist/dml/helpers/entity-builder/relationship-helpers.js:8-11`). A config
  naming `homepage_id` is refused: "is not a column"
  (`src/lib/field/definition/utils/find-field-column.ts`).
- The write path takes a `belongsTo`'s key as a plain value, as the area rows' `area_id` shows
  (`src/lib/document/rows/prepare-block-row.ts`); `prepareDocumentRow` writes any column key of the values
  (`src/lib/document/rows/prepare-document-row.ts`).
- A version keeps the collection's fields (`src/workflows/cms/steps/prepare-cms-version-snapshot.ts:140-150`),
  and a restore runs the update workflow (`restore-cms-document-version.ts:56`), so a relation that is a
  field round-trips and a restored id is checked again.
- Checks against stored data run in `validate-cms-document` from what earlier read steps gave it:
  `list-cms-taken-values` through the service's `list<Plural>`, which leaves soft-deleted rows out, and
  `list-cms-document-media`, refused through `findMissingMedia`
  (`src/lib/document/media/find-missing-media.ts`).
- `collection.columns`, which `admin.defaultColumns`, `admin.useAsTitle` and `order` must name, is the
  model's scalar columns (`src/lib/collection/definition/prepare-collection.ts`,
  `src/lib/collection/table/validate-table-columns.ts`).
- A combobox with `options: { hook }` is drawn by the host's hook (`build-field-config.ts:51-54`) and its
  value checked as single-line text (`src/lib/field/schema/build-value-schema.ts`).
- The Admin's documents route takes no id filter (`documents/validators.ts:4-10`); nothing in the plugin
  resolves a document id to its title.
- No test model holds a `belongsTo` to another registered collection
  (`integration-tests/modules/test-content/models/`).
- `query.graph` filters by a field of a related model in SQL, through `EXISTS` or a subquery, when every
  hop is a DML relation, a module link, or a read-only link's key in the same database. Any other filter
  runs in memory after the fetch. `query.index()` and the Index Module are deprecated
  (`@medusajs/query` 2.22.7, `AGENTS.md`, "Architecture"). Phase 4a's filters build on this.
- A store list filters only by a public boolean with `store: { filterable: true }`
  (`src/lib/collection/store/validate-filterable-fields.ts`), read with Medusa's `booleanString`
  (`src/lib/collection/store/prepare-store-query.ts`). `list-cms-documents` hands the filters to
  `query.graph` as they are, and `mostra_status` wins over a filter of that name.
- Medusa's store lists take a filter as one value or a list. `category_id` of the product routes is
  `z.union([z.string(), z.array(z.string())])` (`@medusajs/medusa` 2.22.7,
  `api/utils/common-validators/products/index.js:15`).
- Medusa's filters take `$in`, `$overlap` and `$contains` (`@medusajs/types` 2.22.7,
  `dal/utils.d.ts:21-41`). Postgres runs the last two on array columns. No test of this repository runs
  them through `query.graph` yet.
- A `manyToMany` on both models makes Medusa derive a pivot table from the two table names, sorted, the
  second pluralized, unless `pivotTable` names it (`@medusajs/utils` 2.22.7,
  `dml/helpers/entity-builder/define-relationship.js:416-436`). The host's migration creates it.
- A generated `update<Plural>` takes a `manyToMany` as a list of ids and replaces the set. The repository
  assigns the list to the relation, and an empty list detaches every row (`@medusajs/utils` 2.22.7,
  `dal/mikro-orm/mikro-orm-repository.js:187-232`). Medusa's docs show the same for a create:
  [Manage Relationships](https://docs.medusajs.com/learn/fundamentals/data-models/manage-relationships#manage-many-to-many-relationship).
- Medusa's soft-delete filter applies to a populated relation too, so a read leaves out a deleted related
  row. Medusa joins the relation with a `LEFT JOIN`, so the row that has it is still found
  (`@medusajs/utils` 2.22.7, `dal/mikro-orm/mikro-orm-repository.js:954-963`).
- The Caching Module tags a cached `query.graph` result with each entity it finds, the rows of a relation
  included (`@medusajs/caching` 2.22.7, `dist/utils/parser.js:36-59`). When `clear-cms-cache` clears the
  tags of a deleted document, it also clears each cached read that has the document in a relation. This
  works only while the cache keeps the relation's rows, `<relation>: [{ id }]`, and the plugin builds the
  key from them after the read.
- `describeModel` keeps a `manyToMany` among `relations` and gives it no column
  (`src/lib/model/describe-model.ts`). No config field can name it, as only a `belongsTo`'s key becomes a
  column (`src/lib/field/definition/validate-relationship-field.ts`).
- `@medusajs/framework/utils` exports `singularize` beside `pluralize`.
- `createFindParams` gives every store list `fields`, `limit`, `offset` and `order`. `prepareListQuery`
  drops a field outside `allowed` without an error (`@medusajs/framework` 2.22.7,
  `http/utils/get-query-config.js:24-70`). The plugin's `allowed` is the store columns and the areas'
  paths (`src/lib/collection/store/prepare-store-query.ts`), so `fields=*,tags.name` answers no tags today.
- Medusa's store routes take no operator from a client, except `$and`, `$or` and a date's operators. Each
  route lists its keys and turns them into Query's filters: `category_id` into `{ categories: { id } }`
  (`@medusajs/medusa` 2.22.7, `api/utils/common-validators/products/index.js:15-41`). No store route of
  Medusa filters by whether a relation holds rows.
- The product list's schema is Medusa's whole shape of a filter. It holds the product's own keys, a date's
  `createOperatorMap`, and `variants`, an object named after the relation that holds the variant's own keys.
  `applyAndAndOrOperators` adds `$and` and `$or` at both levels (`@medusajs/medusa` 2.22.7,
  `api/store/products/validators.js:28-57`, `api/utils/common-validators/common.js:52-55`).
- `createOperatorMap` takes a value, a list, or `$eq`, `$ne`, `$in`, `$nin`, `$like`, `$ilike`, `$re`,
  `$contains`, `$gt`, `$gte`, `$lt` and `$lte`, and no `$exists`. Medusa's store routes use it on
  `created_at`, `updated_at` and `deleted_at` only (`@medusajs/medusa` 2.22.7,
  `api/utils/validators.js:80-107`). `OperatorMap` of `@medusajs/types` holds `$exists`.
- `AllowedFieldFilter` matches each path of `fields` exactly against `allowed`
  (`@medusajs/framework` 2.22.7, `http/utils/field-filtering/field-validator.js:13-23`). A host's
  middleware on `/store/cms/*` adds a path to `req.allowed`, which `validateAndTransformQuery` reads
  (`src/api/middlewares/verify-store-query.ts`, `docs/store-api.md`, "Custom data"). The plugin passes
  such a path to `query.graph` as it is, so a draft target or a hidden column comes through it today.
- Every cached store read carries its collection's tag (`src/workflows/cms/utils/build-cache-options.ts`).
  `clear-cms-cache` clears the tag of the collection it writes (`src/workflows/cms/steps/clear-cms-cache.ts`).
  A cached read holds no tag of a collection it only filters by.
- A collection without drafts writes every document `published`
  (`src/workflows/cms/steps/prepare-cms-write.ts`), so `mostra_status: "published"` names the live
  documents of any collection.
- Payload adds a `join` field to the target, and a join with `count: true` answers `totalDocs`. Its docs
  describe no filter of a list by a join ([Join field](https://payloadcms.com/docs/fields/join),
  [Queries](https://payloadcms.com/docs/queries/overview)). Sanity filters with a subquery built from
  `references()` and `count()`, such as `count(*[_type == "post" && references(^._id)]) > 0`
  ([GROQ functions](https://www.sanity.io/docs/groq-functions)).

## Target Behavior

- A `relationship` field on a `belongsTo`'s key reaches the Admin with its `relationTo`; a write holds the
  id, or `null` when the relation is nullable; an empty text is refused at the field's path, as the
  Admin sends an emptied field as `null` and the foreign key takes no `""`.
- A create, an update, a publish, a restore and the `validate` route refuse an id that names no live
  document of the target, at the field's path. A draft of the target is a live document.
- `GET /admin/cms/collections/:collection/documents/:id/references` answers the live rows that point at
  the document, of any collection, the document itself left out, as `{ collection, field, id }`; the
  workflow behind it and its read step are exported for a host's own code.
- The plugin refuses no unpublish or delete for a reference: a host's `validate` hook does, running the
  `list-cms-references` workflow from its handler - a handler is a step's function, which runs a
  workflow but composes no step; the step serves a host's own workflows.
- Until the plugin's picker, a `relationship` field with `options: { hook }` is drawn as that hook's
  combobox and checked as a relation all the same.
- The store answers the id. `sub-store-query-flow` adds the related document when `fields` names the
  relation.
- Phase 3: a `relationship` field on a `manyToMany` has the key `<singular>_ids`, such as `tag_ids` for
  `tags`. A write holds a list of ids, and `[]` clears the relation. Every id must name a live document of
  the target. The references route answers the rows that hold a document through the pivot.
- Phase 4a: a store list filters by a field with `store: { filterable: true }`: a relationship of either
  kind, a `select`, a `combobox` or a `text_list`. `?category_ids=cat_1` or
  `?category_ids[]=cat_1&category_ids[]=cat_2` answers the documents that hold any of the values, with
  `count` and pages from the database.

## Proposed Solution

Decided (user, 2026-11-22):

- **The field:** `<key>: { type: "relationship", relationTo: "<collection slug>", label }`, its key the
  `belongsTo`'s foreign key. `type` and `relationTo` follow the common CMS shape; the registry checks that `relationTo`
  names the collection whose model the `belongsTo` targets. The key stays the id column, as D9 names it,
  not a name after the relation: the Admin and a write body hold the id, under the
  name the row has.
- **A draft may be referenced:** a relation takes any live (not deleted) document of its target; the
  store answers a relation's document only once it is published (`sub-store-query-flow`).
- **The plugin reads references; the host decides** (user, 2026-11-22). An unpublish or a delete is not
  refused by the plugin for a reference: a host that must keep a document - a page in use as a homepage,
  which D21 leaves to the settings - registers a `validate` hook of `sub-workflow-hooks` and refuses
  there, running the `list-cms-references` workflow; it may check references the config does not know, a
  menu's, in the same handler. The plugin leaves the key as it is, not set to `NULL`, as a soft delete does not
  trip it.
- **References are rows:** `list-cms-references` reads the live rows, which are what the store serves. An
  id held only in a draft version is not among them; publishing that draft once its target is gone is
  refused by the write check. The store answers a draft page's id too, and a storefront treats a page it
  cannot read as missing. `sub-store-query-flow` leaves the draft out of a populated relation.
- **A reference from the same collection counts,** except a document's reference to itself, which is
  left out of the answer.
- **The key is a column of the collection:** `admin.defaultColumns`, `admin.useAsTitle` and `order` may
  name it, and a list ordered by it orders by the id.
- **No relationship field on a block** for now: the config is refused, as `list-cms-references` reads
  collections only.
- **The route answers slugs and field names,** never labels: a label may be a key of the Admin's
  translations, as `validate-cms-singleton` notes; the Admin names them from the projection. Showing the
  references - "Used in", "Related", a page of a document's relations - is
  `sub-admin-building-blocks`' (user, 2026-11-22).
- **The server first:** Phase 1 now; the plugin's picker waits for
  `sub-admin-building-blocks` to decide how the Admin draws its fields. Until then a `relationship` field
  takes `options: { hook }` - a relation with options, which keeps its relation behaviour (D9) - and the
  Admin draws it as the hook's combobox, as the host's `pages` hook does today.
- **Shaped for `manyToMany`** (Phase 3), which a blog's tags need: the field's config is the same, the
  model telling the kind; `list-cms-related-documents` reads a list of ids as it reads one, and
  `list-cms-references` answers the same shape once it reads through a pivot.

Decided for phases 3 and 4 (user, 2026-12-18):

- **`manyToMany` first, then the store's filters, then populated relations.** A blog's categories and
  tags need `manyToMany`, and its filter needs the relation. The first host's blog waits for the release of
  4a and of `sub-store-query-flow` and builds on it with no stopgap.
- **The key of a `manyToMany` is `<singular>_ids`:** `singularize` of the relation's name with `_ids`, as
  a `belongsTo`'s key is `<relation>_id`. The config names the key, as for a `belongsTo`. A write, a
  version, the Admin and the store hold the list of ids under it.
- **A `manyToMany` keeps no order.** A read answers the ids sorted by id, so a version or a page does not
  change between two reads. An order, such as a primary category, needs a pivot model with a rank, which
  `pivotEntity` allows later under the same key.
- **A write replaces the set.** The write passes `<relation>: ids` to the generated create or update, and
  Medusa adds and removes the pivot rows. `[]` clears the relation. A list that holds an id twice is
  refused at the field.
- **The pivot follows the row.** The plugin writes a document's pivot rows with its row: at a create, at a
  save of a draft never published, and at a publish. A draft version of a published document keeps the
  list in its snapshot only.
- **The key is no column of the table.** `admin.defaultColumns`, `admin.useAsTitle` and `order` cannot
  name it, until the plugin's picker shows a list of titles in a cell. The store's `fields` and `defaults` can.
- **Until the plugin's picker,** a `manyToMany` field with `options: { hook }` is drawn as the hook's combobox with
  `multiple`, and one without a hook as the input of a `text_list`.
- **A filter takes the shape of Medusa's store lists:** one value or a list, `?category_ids=cat_1` or
  `?category_ids[]=cat_1&category_ids[]=cat_2`. A list matches a document that holds any of the values.
  A comma does not split a value, as a `select` value may hold one.
- **A filter is declared on the field,** with `store: { filterable: true }`, as for a boolean today. It
  takes a relationship of either kind, a `select`, a `combobox` and a `text_list`. A field of one value
  filters with `$in`, a field on an array column with `$overlap`, and a `manyToMany` through its pivot
  with `{ <relation>: { id: { $in } } }`.
- **A filter keeps its parameter when the field changes kind.** A host that moves `category_ids` from an
  array column to a `manyToMany` keeps `?category_ids=` and its answer.
- **The exported list workflow takes the same values in `filters`.** It turns each value of a filterable
  field into the field's operator, so a host's route gets the store's answer. A value that is an object, a
  host's own operator, passes as it is.

### Alternatives Considered

- **Medusa's module links** (`defineLink`). Rejected: links join models of different modules; inside one
  module a DML relation is Medusa's way, a link adds a pivot table even for one id, and it is written
  outside the module service the plugin writes through.
- **`relationTo` left out,** the target read from the model alone. Rejected for an explicit shape, as an
  established CMS has it (user, 2026-11-22); the registry checks the two agree.
- **`ON DELETE SET NULL`.** Rejected: a homepage the settings hold (D21) would vanish at a
  delete.
- **The plugin refusing an unpublish or a delete of a referenced document** (written and reviewed first,
  2026-11-22). Rejected for the host's hook (user, 2026-11-22): the policy is the project's, a host may
  need references the config does not know, and one relation may want a refusal where another does not.
- **A relation limited to published targets, by config.** Left for the plugin's picker: the first host takes only a published page as a homepage through its
  `pages` hook, which lists published pages, and its `validate` handler on create and update
  (`src/cms/validate-homepage-published.ts`, 2026-11-22), as a draft homepage is one the storefront
  cannot show.
- **`onDelete: "restrict"` on a field,** a refusal by config. Left for later: a host writes its rule in
  the hook today, and the key can come additively.
- **A text column with a hook,** as the host has it. Kept only as the Admin's drawing until the plugin's picker: it
  checks nothing on the server.
- **An array column of ids for a relation within one module** (2026-12-18). Rejected: nothing checks an
  id, a deleted target stays in the list, and no read finds the documents that hold a target. It stays
  right for a commerce entity, which is in another module.
- **A filter value split at commas,** `?category_ids=cat_1,cat_2`. Rejected for Medusa's own shape, which a
  storefront already writes for products.
- **An ordered `manyToMany` now.** Left for later: a blog's categories and tags need no order, and a pivot
  model with a rank comes under the same key.

## Data Model and Persistence

The plugin adds no table. A relation is the host's DML on its own models:

- A `belongsTo` adds its foreign key column and an index `WHERE deleted_at IS NULL`
  (`@medusajs/utils` `dist/dml/helpers/entity-builder/define-relationship.js:286-291`), and DML requires
  the other side, a `hasMany` on the target (`:349`).
- The foreign key of a nullable `belongsTo` is `on delete set null`, as the test module's
  `Migration20261122143614` shows, a required one's has no delete rule, so a hard `DELETE` of its target
  fails (the host's `Migration20261122144827`), and `cascade` when the parent cascades
  (`:190, 276-278`); each rule acts at a hard `DELETE` only, so the plugin's soft delete never trips it, and only a host's `validate`
  hook guards the target.
- `mappedBy` is set on both sides: DML defaults it to the snake-case entity name (`:164, 181`), and a
  model with two relations to one target, or one to itself, needs each named.
- The `hasMany` of a relation stays out of the target's `.cascades()`: a cascade would soft-delete the
  referencing rows with the target and set the key's delete rule to `cascade`.
- A self-relation is Medusa's own pattern: `parent_category` and `category_children` of
  `@medusajs/product`'s `ProductCategory`.
- Migrations are the user's: the test module's in P1a.3, the host's in `sub-singletons`' Phase 3, where
  every stored id must name an existing page, and none be `""`, before the key is added.

## Contracts

All additive. The contract changes freely until a project depends on a published version
(`packages/cms/AGENTS.md`, Plugin Contract), and the first host uses the plugin through yalc.

- **Config:** `RelationshipField` in `FieldConfig`: `type: "relationship"`, `relationTo`, `label`,
  optional `options: { hook }`, `serverValidation`, `admin`.
- **Projection** (`GET /admin/cms/collections`): the field's kind `relationship` and `relationTo`.
- **Writes:** a body holds the id or `null`; an id naming no live document of the target answers 400
  `INVALID_DATA` at the field's path.
- **`GET /admin/cms/collections/:collection/documents/:id/references`:** `{ references: { collection,
  field, id }[] }`, 404 for a document that is not live.
- **Workflows:** the steps `list-cms-related-documents` and `list-cms-references`, and the workflow
  `list-cms-references`, exported from `./workflows` with the others; unpublish and delete unchanged.
- **Store API:** unchanged; a relationship field is a public column.
- **Cost:** a write reads once per target its relationship fields name; a read of references once per
  relationship field that targets the collection, on the foreign key's index.
- **Config (Phase 3):** a `relationship` field takes the key of a `manyToMany`, `<singular>_ids`. The
  projection gives it `multiple: true`.
- **Writes (Phase 3):** a body holds a list of ids or `[]` under the key. An id that names no live
  document, or an id held twice, answers 400 `INVALID_DATA` at the field's path.
- **Reads (Phase 3):** the Admin's and the store's documents hold the key, with the ids sorted by id.
- **Config (Phase 4a):** `store: { filterable: true }` on a relationship, `select`, `combobox` or
  `text_list` field. The config refuses it on any other kind, on a hidden field, and on a block's field,
  as today.
- **Store API (Phase 4a):** a filterable field is a parameter of the list route, one value or a list. An
  empty value answers 400. `listPublishedCmsDocumentsWorkflow` takes the same values in `filters`.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| An id names no live document of the target (unknown, deleted, of another collection) | 400 at the field's path, nothing written | HTTP test (P1b.1) |
| An id names a draft of the target | accepted; the store answers the id | HTTP test (P1b.1) |
| The references of a document live rows point at, of its own collection and of others | each row once per field, the document itself left out | workflow and HTTP tests (P1b.2) |
| The references of a document nothing points at, or of a collection no relationship targets | `[]`; no query when no field targets the collection | step unit tests (P1b.2) |
| An unpublish or a delete of a referenced document, without a host's hook | passes, as today; the referencing row keeps the id | workflow test (P1b.2) |
| A draft version holds the only reference to a deleted document | the delete passes; the draft's publish answers 400 at the field | HTTP test (P1b.1) |
| A restore of a version whose related document is gone | 400 at the field, nothing written; a required relation's version cannot be restored until it is changed | HTTP test (P1b.1) |
| A document's relation set to its own id | accepted; left out of its own references | HTTP and workflow tests (P1b.1, P1b.2) |
| A `relationTo` that is not the model's target, a relationship on a block, a key that is no `belongsTo`'s | the config is refused, naming the collection and the field | registry unit tests (P1a.2) |
| A key `<singular>_ids` that names no `manyToMany` of the model | the config is refused, naming the collection and the field | registry unit tests (P3.1) |
| A write holds an id twice under a `manyToMany` key | 400 at the field, nothing written | unit and HTTP tests (P3.1, P3.3) |
| A write sends `[]` | every pivot row of the document is removed | HTTP test (P3.3) |
| A draft version of a published document changes its tags | the pivot keeps the published set until the publish | HTTP test (P3.3) |
| A write fails after the pivot rows were written | the compensation writes the stored ids back | workflow test (P3.3) |
| A tag is deleted while recipes hold it | their reads leave it out, and the next save that still sends its id is refused at the field | HTTP test (P3.4) |
| A tag is deleted after the store cached a read of a recipe that has it | the next read answers without the tag | HTTP test (P3.4) |
| The references of a tag | each recipe that holds it, once | HTTP test (P3.4) |
| A filter value no document holds | an empty page with `count` 0 | HTTP test (4a) |
| A filter on a field that is not filterable | 400, as today | HTTP test (4a) |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A page in use is unpublished or deleted where no host's hook refuses it. | medium | content | `sub-workflow-hooks` before `sub-singletons`' Phase 3; the first host's hook refuses it for its homepages. | A host without a hook, by its own choice. |
| A save checks an id while another editor deletes its target, and both pass. | low | content | Accepted: the check and a host's refusal run in their own workflows, and a soft delete does not trip the foreign key. | A row pointing at a deleted document; the store answers its id, and the next save refuses it. |
| A host's migration to `belongsTo` adds a foreign key over existing ids. | medium | data | The host's spec says every stored id must name an existing page, and none be `""`, first; the user reviews the migration. | A failed migration until the ids are fixed. |
| `$overlap` or a filter through the pivot runs in memory, and `count` and pages are wrong. | medium | store | The HTTP test of 4a checks `count` and a second page for each kind of field. | None once it passes. |
| A host renames a relation, so its key changes. | low | config | The config refuses a key that names no relation, at the first use of the CMS. | A draft version that holds the old key, which a publish leaves out, as for a removed field. |

**Rollout:** additive; a host opts in per field. For a `manyToMany`, the host adds the relation on both
models, and its migration creates the pivot.

**Rollback:** the host's field goes back to `type: "combobox"` and its model to a text column; the
foreign key goes with the user's migration. A `manyToMany` field goes back to an array column with a
`combobox`, its ids copied by the host's script before its migration drops the pivot.

## Dependencies

- `drafts: false` (5b of `sub-collections-and-documents`), done.
- `sub-singletons`' Phase 3 waits for Phase 1 and for `sub-workflow-hooks`, whose `validate` hook its
  host registers.
- Phase 3 needs Phase 1 only. Until the plugin's picker, a host's options hook draws the field, with `multiple`.
- Phase 4a needs Phase 3 for the filter of a `manyToMany`.
- Phases 3 and 4a are released with `sub-store-query-flow`, built on the same branch (user, 2026-12-18).

## Acceptance Criteria

- [ ] A `relationship` field on a `belongsTo`'s key passes the registry; a wrong `relationTo`, a field on a
      block and a key that is no `belongsTo`'s are refused at the first use of the CMS.
- [ ] A write with an id that names no live document of the target answers 400 with nothing written.
- [ ] The references route answers the rows that point at a document, itself left out.
- [ ] The first host's homepage fields are relations, drawn by its `pages` hook, and its `validate` hook
      refuses an unpublish and a delete of a homepage page - one walkthrough with `sub-singletons`'
      Phase 3.
- [ ] A recipe's tags are written, replaced and cleared through `tag_ids`, and a missing or repeated id is
      refused.
- [ ] The references of a tag list the recipes that hold it.
- [ ] `?tag_ids=` and `?tag_ids[]=` list the recipes that hold any of the tags, with a right `count` over
      two pages.

## Phasing

| Phase | Goal | Prerequisites |
|---|---|---|
| **1 Relations on the server** | `belongsTo` fields: the registry, the write check, the read of references and its route | 5b |
| **3 `manyToMany`** | The key `<singular>_ids`: the registry, the write through the relation, the check of every id, the read as ids, and the references through the pivot, on the test module's tags of recipes | Phase 1 |
| **4a Store filters** | A filterable relationship, `select`, `combobox` or `text_list`, one value or a list, any of them, with a correct `count` and pagination (5d) | Phase 3 |

**Exit gate of Phase 1:** P1a.1 to P1b.2 done; plugin unit tests, HTTP tests, typecheck, admin
typecheck, lint and format check pass; then one walkthrough in the host closes both this phase and
`sub-singletons`' Phase 3, which starts once P1b.2 and `sub-workflow-hooks` are done: the homepage fields
`relationship`s drawn by the `pages` hook, a homepage page refused by the host's hook.

**Exit gate of Phase 3:** P3.1 to P3.5 are done. Plugin unit tests, the HTTP tests of P3.3 and P3.4,
typecheck, admin typecheck, lint and format check pass, and `yarn test:admin` passes, run after the user's yes. Then the
user's walkthrough in the test app: a recipe's tags saved, published, replaced and cleared, and read from
the store. The walkthrough moved to the exit gate of `sub-store-query-flow`.

**Exit gate of Phase 4a:** P4a.1 to P4a.4 are done. Plugin unit tests, the HTTP tests of P4a.3, typecheck,
admin typecheck, lint and format check pass. Then the user's walkthrough in the test app: the store's list
of recipes filtered by a tag, a related recipe, a status and a label, with one value and with a list. The
walkthrough moved to the exit gate of `sub-store-query-flow`.

## Implementation Plan

### Phase 1

#### Sub-phase 1a - The field

1. **P1a.1 - A `belongsTo`'s foreign key in the model's description**
   - **Outcome:** `ModelRelation` of a `belongsTo` carries `foreignKey`: `options.foreignKeyName`, or
     `camelToSnakeCase` of `<name>Id`, through Medusa's own `getForeignKey` (`@medusajs/framework/utils`).
   - **Areas:** `src/lib/model/types/model-description.ts`, `src/lib/model/describe-model.ts`,
     `src/lib/area/model/validate-area-link.ts` (reads `foreignKey` in place of `` `${owner.name}_id` ``).
   - **Verification:** `describe-model` unit tests - the default key, a camelCase relation name, a
     `foreignKeyName`, and the key absent from `columns`. `yarn test:unit`, `yarn typecheck`, `yarn lint`,
     `yarn format:check`.
   - **Verified:** 1028 unit tests, typecheck, admin typecheck, lint and format check pass (2026-11-22).

2. **P1a.2 - `relationship` in the config, the registry and the projection**
   - **Outcome:** a `relationship` field on a `belongsTo`'s key reaches `GET /admin/cms/collections` with
     its kind and `relationTo`; a write's shape takes one non-empty single-line id or `null`; the key joins
     `collection.columns`. Refused in the config, naming the collection and the field: a key that is no
     `belongsTo`'s, a `relationTo` that is no registered collection or not the relation's target, a target
     that is a block, a relationship field on a block, and a field of another type on a `belongsTo`'s key.
     A non-nullable `belongsTo` needs its field, as `validateRequiredColumns` asks of a column, and a
     `serverValidation` refusing `null`. The field takes `options: { hook }`, checked as a combobox's hook
     name is; the Admin draws a field with a hook as the hook's combobox and one without as a text input,
     and shows its value as the combobox's or as text, so the Admin typechecks at every step.
   - **Areas:** `src/lib/config/types/field.ts` (`RelationshipField` in `FieldConfig`),
     `src/lib/field/constants/field-types.ts`, `src/lib/field/types/field.ts` (`FieldKind`,
     `RegistryField.relationTo`), `src/lib/field/definition/utils/find-field-column.ts` (a `belongsTo`'s key as
     the field's column, nullable as the relation), `src/lib/field/required/validate-required-columns.ts`,
     `src/lib/collection/definition/prepare-collection.ts` and
     `src/lib/collection/table/validate-table-columns.ts` (the key among `columns`),
     `src/lib/block/prepare-block.ts` (the refusal on a block), `src/lib/field/definition/prepare-field.ts`
     (`relationTo` and the hook projected), `src/lib/field/definition/validate-field-column.ts` and
     `src/lib/field/options/validate-options-hook.ts` (the hook checked for a relationship too, its messages
     naming the field's type), `src/lib/field/server-validation/utils/list-schema-types.ts` (the kind in its
     exhaustive `switch`), `src/lib/collection/definition/validate-relationship-targets.ts` (new, run by
     `prepare-collection.ts`, which has every collection's config, as `prepare-collection-actions` reads it;
     it also asks a required `belongsTo` for its field),
     `src/lib/block/validate-block-fields.ts` (new: the refusal on a block),
     `src/lib/model/describe-model.ts` (`foreignKeyColumns`, each key as a text column),
     `src/lib/field/schema/build-value-schema.ts` (`buildValueSchema`, shared with the Admin),
     `src/lib/collection/types/collection.ts`, `src/admin/cms/common/field/utils/build-field-config.ts` and
     `src/admin/cms/common/document-field-value/document-field-value.tsx` (the kind in their maps).
   - **Verification:** `prepare-registry` unit tests per refusal, a valid relation, and the key in
     `columns`, `defaultColumns` and `useAsTitle`; a `build-document-schema` test of the value; a
     `list-cms-collections` test of `relationTo` and the hook. `yarn test:unit`, `yarn typecheck`,
     `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.
   - **Verified:** 1028 unit tests, typecheck, admin typecheck, lint and format check pass (2026-11-22). The
     field's checks are built in `validate-relationship-field`, and `""` is refused.

3. **P1a.3 - The test module's relation** (the user's migration)
   - **Areas:** `integration-tests/modules/test-content/models/` - `TestSettings.featured_recipe`, a nullable
     `belongsTo` to `TestRecipe`, and `TestRecipe.featured_in`, its `hasMany`; `TestRecipe.related_recipe`,
     a nullable `belongsTo` to `TestRecipe` itself, and `TestRecipe.related_by`, its `hasMany`; the test
     config's `featured_recipe_id: { type: "relationship", relationTo: "recipe", label: "Featured recipe" }`
     on `settings` and `related_recipe_id` on `recipe`, the same way. A singleton's reference and a
     collection's own give the references read two sources; a collection with drafts covers a draft
     version, a restore and a reference to itself. The relation is generic, so these prove it for every pair.
   - **Verification:** `yarn typecheck`, `yarn lint`, `yarn format:check`; the user's
     `yarn test:db:generate` and migration; `yarn test:integration:http` passes.
   - **Verified:** the user's `Migration20261122143614` runs. 188 HTTP tests, typecheck, lint and format
     check pass (2026-11-22).

**Exit gate of 1a:** P1a.1 to P1a.3 done and their checks passing.

#### Sub-phase 1b - The checks

1. **P1b.1 - A relation's id is a live document of its target**
   - **Outcome:** a create, an update, a publish and the `validate` route refuse an id that is no live
     document of the target, at the field's path; `null` passes when the field allows it; the Admin's
     read answers the key.
   - **Areas:** `src/workflows/cms/steps/list-cms-related-documents.ts` (new: for each relationship field
     holding a value, the live ids among the submitted ones, one `list<Plural>` per target, as
     `list-cms-taken-values` reads, without its `id: { $ne }` exclusion, so a document may point at
     itself), `validate-cms-document.ts` (a `related` input, `findMissingRelations`
     in `src/lib/document/relations/`, as `findMissingMedia` is in `media/`),
     `create-cms-document.ts`, `update-cms-document.ts` (both branches), `publish-cms-document.ts`,
     `validate-cms-document.ts` (the workflow), each workflow's JSDoc of its steps, `src/workflows/index.ts`.
   - **Verification:** unit tests of the step, of `findMissingRelations` and of `validate-cms-document`'s
     new error; HTTP tests - `featured_recipe_id` in the Admin's read, a deleted recipe's id and `""`
     refused on `settings`, a draft recipe's id accepted, the `validate` route reporting it; on `recipe`,
     a recipe pointing at itself accepted, a published recipe's draft pointing at a recipe deleted since
     refused at its publish, and a restore of a version whose related recipe is gone refused. `yarn test:unit`, `yarn test:integration:http`, `yarn typecheck`,
     `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.
   - **Verified:** 1037 unit tests, 197 HTTP tests (`integration-tests/http/cms/relationships.spec.ts`
     among them), typecheck, admin typecheck, lint and format check pass (2026-11-22).

2. **P1b.2 - The references of a document**
   - **Outcome:** `GET /admin/cms/collections/:collection/documents/:id/references` answers
     `{ references: { collection, field, id }[] }`: the live rows pointing at the document, of any
     collection, one per field, the document itself left out; 404 for a document that is not live.
     Unpublish and delete are unchanged.
   - **Areas:** `src/workflows/cms/steps/list-cms-references.ts` (new: given a collection and an id, every
     relationship field whose `relationTo` is the collection, read from the registry, one `query.graph`
     per field filtered by its key, none when no field targets the collection; its input type declared
     here only, as both are re-exported through `export *`), `src/workflows/cms/workflows/list-cms-references.ts`
     (new: `getCmsDocumentStep` with `with_areas: false`, as `unpublish-cms-document.ts` reads, then the
     step, as `list-cms-documents` has a step and a workflow), `route.ts` in
     `src/api/admin/cms/collections/[collection]/documents/[id]/references/`, its matcher (GET,
     `ensureCollection`) in `[id]/middlewares.ts` beside `/versions` and `/unpublish`,
     `src/workflows/index.ts`.
   - **Verification:** step unit tests (no relation to the collection, no reference, references from
     two fields and from the collection itself, a reference to itself left out); a workflow test,
     `integration-tests/http/cms/workflows/references.spec.ts`, the references of a recipe the settings
     and another recipe point at, and a delete of it passing as today; an HTTP test of the route and its
     404. `yarn test:unit`, `yarn test:integration:http`, `yarn typecheck`, `yarn typecheck:admin`,
     `yarn lint`, `yarn format:check`.
   - **Verified:** 1041 unit tests, typecheck, admin typecheck, lint and format check pass.
     `integration-tests/http/cms/relationships.spec.ts` and `integration-tests/http/cms/workflows/references.spec.ts`
     pass in the user's run (user, 2026-11-22).

**Exit gate of 1b:** P1b.1 and P1b.2 done and their checks passing; with `sub-workflow-hooks`,
`sub-singletons`' Phase 3 may start, and its walkthrough closes Phase 1.

- **Verified:** the user's walkthrough in the host passes, with `sub-singletons`' Phase 3: the homepage
  fields' relations drawn by the `pages` hook, a save naming a deleted page refused at its field, and the
  host's `validate` handler (`src/workflows/hooks/validate-cms-documents.ts`) refusing an unpublish and a
  delete of a homepage page while another page passes (user, 2026-11-22). Committed in `8888f31`,
  `80aca67` and `3393f0d`.

### Phase 3

1. **P3.1 - The key of a `manyToMany` in the registry**
   - **Outcome:** `describeModel` gives a `manyToMany` its key, `singularize` of the relation's name with
     `_ids`. A `relationship` field on that key passes, with `multiple: true` in the projection. Its value is
     a list of non-empty single-line ids, with no id twice. Refused in the config, naming the collection and
     the field: a key that names no `manyToMany`, a `relationTo` that is not its target, a field of another
     type on the key, and the key in `admin.defaultColumns`, `admin.useAsTitle` or `order`. The store's
     `fields` and `defaults` may name the key.
   - **Areas:** `src/lib/model/types/model-description.ts`, `src/lib/model/describe-model.ts`,
     `src/lib/field/definition/utils/find-field-column.ts`,
     `src/lib/field/definition/validate-relationship-field.ts`,
     `src/lib/collection/definition/validate-relationship-targets.ts`, `src/lib/field/types/field.ts`,
     `src/lib/field/definition/prepare-field.ts`, `src/lib/collection/definition/prepare-collection.ts`,
     `src/lib/collection/store/prepare-store-query.ts`, `src/lib/field/schema/build-value-schema.ts`.
   - **Verification:** `describe-model` and `prepare-registry` unit tests for the key, each refusal and a
     valid field, and a `build-document-schema` test of a list, `[]` and an id held twice. `yarn test:unit`,
     `yarn typecheck`, `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.
   - **Verified:** 1869 unit tests, typecheck, admin typecheck, lint and format check pass (2026-12-18). The
     key is `ModelRelation.idsKey`, named by `formatIdsKey`, and a nullable array column of
     `idsKeyColumns`, which a `relationship` field may sit on. `buildRelationshipSchema` checks the value.
     The Admin list's filters leave the key out, as it is no column.

2. **P3.2 - The test module's tags on recipes**
   - **Outcome:** `TestRecipe.tags` and `TestTag.recipes`, a `manyToMany` with `mappedBy` on both sides.
     The recipe collection gets its field `tag_ids` in P3.3. Until P3.3, a store read would ask
     `query.graph` for `tag_ids`, which the model does not have.
   - **Areas:** `integration-tests/modules/test-content/models/test-recipe.ts`, `test-tag.ts`.
   - **Changes:** you generate the migration with `yarn test:db:generate`.
   - **Verification:** the migration creates the pivot and changes no other table. The pivot's foreign keys
     are `on delete cascade`, which the create's compensation needs, as it deletes a new document for good.
     `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test:integration:http` passes as before.
   - **Verified:** the user's `Migration20261218180924` creates `test_recipe_test_tags` alone, its foreign
     keys `on delete cascade`. 1869 unit tests, 260 HTTP tests, typecheck, lint and format check pass
     (2026-12-18).

3. **P3.3 - The write and the read**
   - **Outcome:** the recipe collection gets the field `tag_ids`, `relationTo: "tag"`, in its form. A
     create, an update, a publish and a restore pass `<relation>: ids` to the generated method, and a
     compensation writes the stored ids back. The Admin's read and the store's read get `<relation>.id`
     from `query.graph` and answer the key with the ids sorted by id. A version keeps the key in its
     snapshot.
   - **Areas:** `integration-tests/modules/test-content/cms-config.ts`,
     `src/lib/document/rows/prepare-stored-values.ts`, `prepare-document-row.ts`,
     `src/workflows/cms/steps/create-cms-document-content.ts`, `update-cms-document-content.ts`,
     `get-cms-document.ts`, `list-cms-documents.ts`, `src/lib/document/store/build-store-read-fields.ts`,
     `build-store-document.ts`, and one helper of its own in `src/lib/document/relations/` for each
     direction between the key and the relation.
   - **Verification:** unit tests of the two helpers and of the compensation's rows. HTTP tests in
     `integration-tests/http/cms/relationships.spec.ts`: a write, a replace and a clear, a draft version of
     a published recipe that leaves the pivot as it is until its publish, a restore, and the store's sorted
     ids.
   - **Verified:** 1885 unit tests, 264 HTTP tests, typecheck, admin typecheck, lint and format check pass
     (2026-12-18). The collection's `idsKeyRelations` maps each key to its relation, which
     `prepareManyToManyWrite` and `prepareManyToManyRead` use. Two parts came forward, so the recipe's form
     and the references of a tag work at once: the Admin draws the field as the hook's combobox with
     `multiple` or as a chip input, and `list-cms-references` reads through the pivot, with a unit test.

4. **P3.4 - The check and the references**
   - **Outcome:** every id of the list must name a live document of the target, and each missing one gives
     an error at the field that names it. The references of a document read the rows that hold it through
     the pivot, built in P3.3. A deleted target is left out of every read. Its delete clears the cached store reads of
     the documents that have it, through the tags Medusa gives a relation's rows.
   - **Areas:** `src/workflows/cms/steps/list-cms-related-documents.ts`,
     `src/lib/document/relations/find-missing-relations.ts`,
     `src/workflows/cms/steps/list-cms-references.ts`.
   - **Verification:** unit tests of both steps and of `findMissingRelations`. HTTP tests in
     `integration-tests/http/cms/relationships.spec.ts` and
     `integration-tests/http/cms/workflows/references.spec.ts`, a deleted tag included. One HTTP test reads
     a recipe from the store through the cache, deletes one of its tags, and reads the recipe without it.
   - **Verified:** 1896 unit tests, the 24 tests of both HTTP files, typecheck, admin typecheck, lint and
     format check pass (2026-12-18). `listHeldIds` lists the ids of either kind of field, for the step and
     for `findMissingRelations`.

5. **P3.5 - The field in the Admin, the docs and the changeset**
   - **Outcome:** a field with a hook is drawn as the hook's combobox with `multiple`, and one without as
     the input of a `text_list`, both built in P3.3. A read-only view shows the list. The docs describe the
     field, and a changeset announces it.
   - **Areas:** `src/admin/cms/common/field/utils/build-field-config.ts`,
     `src/admin/cms/common/document-field-value/document-field-value.tsx`, a scenario under
     `integration-tests/admin/scenarios/saving/`, `docs/relationships.md`, `docs/models.md`, a file in
     `.changeset/`.
   - **Verification:** `yarn typecheck:admin`. The new scenario, then the whole `yarn test:admin`, run
     after the user's yes.
   - **Verified:** the new scenario and the whole `yarn test:admin`, 54 tests, pass (2026-12-18). The
     read-only views already showed a list. The Admin sends an emptied field as `null`, which clears the
     relation as `[]` does. The changeset waits for the pull request, as SDLC.md writes it then.

### Phase 4a

1. **P4a.1 - The filterable fields in the config and the store's schema**
   - **Outcome:** `store: { filterable: true }` passes on a relationship of either kind, a `select`, a
     `combobox` and a `text_list`. It is still refused on a hidden field, on a block's field and on any
     other type. The list route takes a parameter per such field: one non-empty value or a list of them,
     as Medusa's store lists take `category_id`. An empty value answers 400, and a comma splits nothing. A
     boolean keeps `booleanString`. The schema of one value or a list is the Admin list's `textFilter`,
     moved to a helper of its own that both use.
   - **Areas:** `src/lib/collection/store/validate-filterable-fields.ts`,
     `src/lib/collection/store/prepare-filterable-fields.ts`, `src/lib/collection/store/prepare-store-query.ts`,
     `src/lib/collection/table/build-admin-list-filters.ts`, and the helper of the schema beside them.
   - **Verification:** `prepare-registry` unit tests: each kind that takes a filter, each refusal, and a
     schema that takes one value and a list and refuses an empty value. `yarn test:unit`, `yarn typecheck`,
     `yarn lint`, `yarn format:check`.
   - **Verified:** 1924 unit tests, typecheck, admin typecheck, lint and format check pass (2026-12-18). The
     schema is `buildFieldFilter` in `src/lib/collection/utils/`, a boolean's and a list's both, and the kinds
     are `STORE_FILTER_KINDS`. The tests sit in `prepare-store-query.unit.spec.ts` beside the boolean's, as the
     check needs no model.

2. **P4a.2 - The values as operators**
   - **Outcome:** a helper turns each value of a filterable field into the field's operator: `$in` for a
     field of one value (a `belongsTo`, a `select`, a `combobox` on a text or enum column), `$overlap` for
     an array column (a `text_list`, a `multiple` combobox), and `{ <relation>: { id: { $in } } }` for a
     `manyToMany`, its key replaced by its relation. A boolean passes as it is, and so does a value that is
     an object, a host's own operator. `list-cms-documents` runs it on its `filters`, so the store's route
     and the exported `listPublishedCmsDocumentsWorkflow` answer the same.
   - **Areas:** a helper in `src/lib/collection/store/`, `src/workflows/cms/steps/list-cms-documents.ts`,
     the JSDoc of `list-published-cms-documents.ts`.
   - **Verification:** unit tests of the helper, one per kind and the object passed as it is, and of the
     step's filters. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.
   - **Verified:** 1924 unit tests, typecheck, lint and format check pass (2026-12-18). The helper is
     `buildStoreFilters`, and `isArrayColumnField` in `src/lib/field/utils/` tells an array column. The test
     config's filterable fields of P4a.3 came forward, as the step's unit tests read that config.

3. **P4a.3 - The test config and the HTTP tests**
   - **Outcome:** the recipe's `tag_ids`, `related_recipe_id`, `status` and `labels` are filterable.
   - **Areas:** `integration-tests/modules/test-content/cms-config.ts`,
     `integration-tests/http/cms/store-cms-documents.spec.ts`,
     `integration-tests/http/cms/workflows/read-published-cms-documents.spec.ts`.
   - **Verification:** HTTP tests, run after the user's yes:
     - each kind with one value and with a list, which matches a recipe that holds any of them
     - `count` and a second page for `$overlap` and for the pivot
     - an empty value and a field that is not filterable, which answer 400
     - the workflow, which takes the same values in `filters`
   - **Verified:** the 30 tests of `store-cms-documents.spec.ts` and the 7 of
     `read-published-cms-documents.spec.ts` pass (2026-12-18). `$overlap` and the filter through the pivot
     run in SQL: `count` and the second page are right, and a recipe that holds two of the tags counts once.
     A recipe a tag filter matches still answers every tag in `tag_ids`.

4. **P4a.4 - The docs**
   - **Outcome:** the docs describe the filters of each kind. The changeset waits for the pull request.
   - **Areas:** `docs/fields.md`, `docs/store-api.md`, `docs/relationships.md`.
   - **Verification:** every link and anchor resolves, and each example matches the config types.
   - **Verified:** `docs/fields.md` has "Store filters", which `docs/store-api.md`, `docs/workflows.md` and
     `docs/relationships.md` link to (2026-12-18).

## Short Tracker

- `done` - Phases 1, 3 and 4a

## Short Changelog

- 2026-11-22 - Moved from the relation slice of `sub-collections-and-documents` (5a, 5c). Reviewed four
  times by one reviewer, every finding applied, and approved by the user.
- 2026-11-22 - The plugin's refusal in P1b.2 replaced by the read of references and its route. The refusal
  is the host's, through `sub-workflow-hooks` (user).
- 2026-11-24 - Phase 2's picker takes the relationship filter of a table from 2d of
  `sub-admin-building-blocks`.
- 2026-12-18 - Module links are no longer rejected for their filters: `query.graph` filters through them
  without the Index Module.
- 2026-12-18 - Phase 3 `manyToMany` comes first. Phase 4 splits into 4a, the store's filters, lists of
  ids included, and 4b, related documents on request in `fields` (user).
- 2026-12-18 - Phase 4b holds the relations of the Store API: Medusa's shape of a filter, extended with
  `$exists`, and related documents in `fields`, whose paths come through `req.allowed` (user).
- 2026-12-18 - A related document always carries `id`, `mostra_published_at` and `updated_at` (user).
- 2026-12-18 - A hidden field of a related document is never answered, the workflow adds the rule to every
  relation, and a singleton is among the targets (user).
- 2026-12-18 - Closed. Phase 4b moved to `sub-store-query-flow`, with the walkthroughs of phases 3 and 4a, and
  Phase 2 and its question to the main spec's Implementation Order (user).
