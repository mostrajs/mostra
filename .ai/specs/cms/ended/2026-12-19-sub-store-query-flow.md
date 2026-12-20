# The store list's query on Medusa's flow

**Date:** 2026-12-19
**Status:** done
**Task:** MOS-73
**Area:** backend
**Related:** [main-spec](../2026-11-04-main-spec.md), D9, D10, D20,
[sub-relations](./2026-11-22-sub-relations.md)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-12-19-sub-store-query-flow.md`

## TLDR

A storefront reads `GET /store/cms/:collection` with Medusa's JS SDK, as it reads `/store/products`. This
sub-spec follows that one route from the endpoint to `query.graph` and changes two places of it:

- **The schema the list takes.** It gets Medusa's shape of a filter: `$and` and `$or`, a date's operators,
  and an object per relation, as the product list has `variants`.
- **What `listCmsDocumentsStep` hands `query.graph`.** A relation's object in `filters` and a relation's
  path in `fields` reach a related document only when it is published, and only its public fields. The
  step asks for that through Query's context, which the host's module service reads: it extends the
  plugin's `MostraService` in place of `MedusaService`.

The route, the workflow's input and the parameters Medusa sets stay as they are. The use case is a blog:
posts with a category, a `belongsTo`, and tags, a `manyToMany`. The store lists the tags that have posts,
and a post with its tags' names. The tests run on the `Test*` models: a recipe with `tags` and
`related_recipe`, and a tag.

## Problem

A blog's storefront cannot list the tags that have a published post. A store list filters a document by
its own fields only, so the storefront would read every post. A post's tags come as ids. `fields` may
name `tags.name`, but the step drops what it reads, and a tag's `recipes.title` answers drafts.

## Current State and Evidence

### The route today, from the endpoint to `query.graph`

1. **Middleware.** `ensureStoreCollection`, then `verifyStoreQuery("list")`, which runs Medusa's
   `validateAndTransformQuery` on the collection's `storeQuery.list`
   ([middlewares.ts](../../../../packages/cms/src/api/store/cms/[collection]/middlewares.ts),
   [verify-store-query.ts](../../../../packages/cms/src/api/middlewares/verify-store-query.ts)).
2. **The schema.** `z.strictObject` of `createFindParams` without `with_deleted`, and one key per
   filterable field, through `buildFieldFilter`: one value or a list, or a boolean
   ([prepare-store-query.ts:63](../../../../packages/cms/src/lib/collection/store/prepare-store-query.ts#L63)).
   It has no `$and`, `$or`, operator, date or relation.
3. **The route.** It passes `req.queryConfig.fields` and `req.filterableFields` to
   `listPublishedCmsDocumentsWorkflow` as they are. It passes `skip` and `take` of
   `req.queryConfig.pagination` as `offset` and `limit`, and `order` as the string of
   `req.validatedQuery` ([route.ts:15-27](../../../../packages/cms/src/api/store/cms/[collection]/route.ts#L15-L27)).
4. **The workflow.** It adds `status: "published"`, and `-mostra_published_at` as the default order
   ([list-published-cms-documents.ts:37,60](../../../../packages/cms/src/workflows/cms/workflows/list-published-cms-documents.ts#L37)).
5. **The step.** `listCmsDocumentsStep` builds the selection with `buildStoreSelection` and
   `buildStoreReadFields`, the filters with `buildStoreFilters`, and the pagination from `offset`, `limit`
   and `order`. It calls `query.graph`, then `prepareManyToManyRead` on each row
   ([list-cms-documents.ts:143-170](../../../../packages/cms/src/workflows/cms/steps/list-cms-documents.ts#L143-L170)).

What reaches `query.graph` today equals what Medusa's flow would give. The gaps are in step 2 and step 5.

### Medusa's product list (`@medusajs/medusa` 2.22.7)

- The schema is `createFindParams`, merged with the product's keys, `variants` and
  `applyAndAndOrOperators(...)`, then `.strict()` and a `transform` that turns `tag_id` into
  `tags: { id }` at each level of `$and` and `$or` (`api/store/products/validators.js:36-58`).
- `validateAndTransformQuery` adds `req.allowed` to the route's `allowed`, and sets `req.filterableFields`
  and `req.queryConfig` (`@medusajs/framework`, `http/utils/validate-query.js:62,92-93`).
  `prepareListQuery` turns `*tags` into `tags.*` and refuses an `order` outside `allowed`
  (`http/utils/get-query-config.js:87,105`).
- The route passes `fields`, `filterableFields` and `pagination` to `query.graph` as they are
  (`api/store/products/route.js:20-24`).
- `/store/product-tags` answers a tag's published products through
  `context: publishedProductsContext()`. The Product module reads it and sets `populateWhere` in its own
  service. Medusa's comment: "a relation cannot be filtered from the parent's `where`"
  (`api/store/utils/published-products-context.js`, `@medusajs/product`,
  `utils/published-products-context.js`).

### Findings

1. **`applyAndAndOrOperators` loosens a strict schema.** Zod 4.6.6's `merge` takes the second schema's
   `catchall` (`zod/v4/core/util.js:479`), so an unknown key is dropped without a 400 until `.strict()`
   runs again. Medusa's product list is strict at the top only: an unknown key inside `$and` or `variants`
   is dropped, as its schema is a plain object made strict after the merge. A strict schema passed in
   keeps `$and` and `$or` strict, as their items are that schema. Checked with a script on the installed
   packages ([lesson](../../../lessons/applyandandoroperators-drops-strict-from-the-schema-it-merges.md)).
2. **`allowed` names columns, not rows.** `AllowedFieldFilter` matches each path exactly, and `*tags`
   needs `tags`. It then reads `tags.*`: every column of the target, `mostra_status` and a hidden field
   included (`http/utils/field-filtering/field-validator.js`). A path outside `allowed` is dropped
   without a 400 (`http/utils/get-query-config.js`). A bare `*` is such a path: `FieldParser` reads it as
   a relation without a name, so `fields=*,tags.name` reads `id` and `tags.name` only. `+tags.name` adds
   the path to the defaults (`http/utils/field-filtering/field-parser.js`).
3. **The store relations limit is a depth.** `validateRelationsLimit` counts the segments of each path,
   not the relations (`http/utils/relations-limit.js`).
4. **A relation's path passes unchecked.** `buildStoreSelection` drops a path whose first segment is a
   field, and passes any other path on
   ([build-store-selection.ts:47-49](../../../../packages/cms/src/lib/document/store/build-store-selection.ts#L47-L49)).
   `tags` is the relation, not the field `tag_ids`, so `tags.name` reaches `query.graph`.
   `prepareManyToManyRead` then turns the rows into `tag_ids` and deletes `tags`
   ([prepare-many-to-many-read.ts:26](../../../../packages/cms/src/lib/document/relations/prepare-many-to-many-read.ts#L26)),
   so the answer has no names. A tag's `recipes.title` answers draft recipes.
5. **The schema cannot see a target's fields.** `prepareCollection` builds `storeQuery` and gets the
   other collections as configs only
   ([prepare-collection.ts:63,202](../../../../packages/cms/src/lib/collection/definition/prepare-collection.ts#L63)).
6. **A module sets `populateWhere` in its own service, from Query's context.**
   - A module service's typed `FindConfig` has `options`, "ORM specific defined options"
     (`@medusajs/types`, `common/common.d.ts:93-95`). `buildQuery` assigns them to MikroORM's find options
     (`@medusajs/utils`, `modules-sdk/build-query.js:36-37`). `query.graph` exposes none of them but
     `strategy`.
   - `query.graph` takes a typed `context`, which reaches the service as `filters.context`
     (`@medusajs/types`, `modules-sdk/remote-query-object-from-string.d.ts:46-48`, `@medusajs/query`,
     `query/module-data-fetcher.js:131`). Medusa's docs have a custom module's service override its
     generated `list` and `listAndCount` methods, take `context` out of `filters` and call `super`
     ([Query Context](https://docs.medusajs.com/learn/fundamentals/query/query-context)). A related model
     of the same module gets its context in the same call.
   - The Product module does so for `/store/product-tags`. Its overrides turn the route's
     `publishedProductsContext()` into `config.options.populateWhere`, added to what is there
     (`@medusajs/product`, `services/product-module-service.js:89-125`,
     `utils/published-products-context.js`). Its relations are of our kinds: a tag's products are a
     `manyToMany`, a collection's a `hasMany`.
   - A generated `MedusaService` method does not take `context` out of `filters`, so `buildWhere` copies it
     into the `where`. Checked in P1a.2 with the test module's service on `MedusaService`: a store read
     with a relation's path answers 500 `unknown_error`, and the log says
     `Trying to query by not existing property TestRecipe.context`
     ([lesson](../../../lessons/a-generated-list-method-puts-query-context-into-the-where.md)).
   - `MedusaService(models)` is a function that builds a class with the generated methods
     (`modules-sdk/medusa-service.js:187-345`). The rule that names them is not exported (`:27`).
   - `query.graph` also spreads `pagination` into the root's arguments, and an `options` key there reaches
     `FindConfig.options` (`@medusajs/query`, `query/to-remote-query.js:94-102`,
     `module-data-fetcher.js:120`). No type and no doc names that path.
   - Query's cache key holds the whole query, `context` included (`query/cache.js`).

   MikroORM 6.6.17, which Medusa installs, takes `populateWhere` in three forms
   (`@mikro-orm/core`, `drivers/IDatabaseDriver.d.ts:77-85`,
   [Populating relations](https://mikro-orm.io/docs/populating-relations)):
   - **`"all"`** is the default and loads every related row whatever the root's `where`, which is why a
     tag's `recipes.title` answers drafts today.
   - **`"infer"`** applies the root's conditions on a relation to the loaded rows too. The same condition
     then filters the roots, so a tag without a published recipe would leave the list.
   - **An object** is a condition on the loaded rows only, and changes no root:
     `{ recipes: { mostra_status: "published" } }`. The Product module passes this form.
7. **A cached read is tagged with the rows `query.graph` found.** Each row gets `<Type>:<id>`, and a row
   found in a list also gets `<Type>:list:*` (`@medusajs/caching`, `utils/parser.js`,
   `buildAffectedCacheKeys`). `clear-cms-cache` clears the tags of the rows a write touches, with the
   operation `updated` for a publish, which clears `<Type>:list:*` too, and the collection's own tag
   ([clear-cms-cache.ts:70](../../../../packages/cms/src/workflows/cms/steps/clear-cms-cache.ts#L70)). So a
   cached read whose relation found no row of the target, such as a tag whose only recipe is a draft
   that `populateWhere` keeps out, has no tag of the target, and the draft's publish does not clear it. A
   row dropped after the read keeps its tags. A list filtered by a relation alone carries no tag of the
   target either. Every cached store read carries its own collection's tag
   ([build-cache-options.ts](../../../../packages/cms/src/workflows/cms/utils/build-cache-options.ts)), so
   clearing that tag on a write of the target clears both.
8. **Medusa reads a plugin from its build.** `getResolvedPlugins` finds the plugin's `package.json` from
   `resolve`, an absolute path included, and loads its code from `.medusa/server/src`
   (`@medusajs/utils`, `common/get-resolved-plugins.js`). The root `.gitignore` ignores `.medusa`, so a
   test plugin's code there needs an exception. The HTTP tests' Jest transforms a `.ts` file there, and
   Medusa sorts the plugin's wildcard matcher before the route's own (`http/routes-sorter.js`): checked
   through the route in P1a.1.

## Target Behavior

Every rule is checked through `GET /store/cms/:collection`, which a storefront calls with the query's
parameters, so one check runs the whole flow: the middleware, the route, the workflow, the step and
`query.graph` (user, 2026-12-19). The checks are HTTP tests of the route on the test module:
`integration-tests/http/cms/store-cms-documents.spec.ts`.

- `GET /store/cms/tag?recipes[id][$exists]=true` lists the tags that have at least one published recipe,
  with a right `count` and pages. A draft or deleted recipe does not count.
- With `tags.name` in `req.allowed`, `GET /store/cms/recipe?fields=+tags.name` answers each recipe with
  its tags, each with `id`, `name`, `mostra_published_at` and `updated_at`.
- `GET /store/cms/tag?fields=+recipes.title` leaves a draft recipe out of a tag's recipes, and
  `related_recipe.title` answers `null` for a draft.
- `$or` and `$and` combine the filters, and `cooked_at` takes `$gte` and `$lt`.
- An unknown key answers 400 at the top level, and is dropped inside `$and`, `$or` or a
  relation's object.
- A recipe's publish changes the list of tags at the next read, through the cache.

## Proposed Solution

Decided (user, 2026-12-19):

- **A relation's paths reach `allowed` through a host's middleware,** which adds them to `req.allowed`, as
  for Medusa's own store routes. The plugin adds none to the collection's `allowed`. A blog's host adds
  `tags.name` for one field and `tags` for `*tags`.
- **The workflow's `filters` keep the store's shape,** as today: `tag_ids`, and a relation's object under
  the relation's name. The route passes `req.filterableFields` as it is, and the step turns them into
  Query's filters. A host that runs the workflow passes the same filters as a storefront.
- **The single document's routes get relations in `fields` too,** in the same phase as the list.
  `getCmsDocumentStep` builds its selection with the same `buildStoreSelection`, so a path answers the
  same on both.
- **An unknown key inside `$and`, `$or` or a relation's object is dropped,** as Medusa's product list
  drops it (Finding 1). An unknown key at the top level answers 400, as today.
- **A host's module service extends the plugin's `MostraService`,** in place of `MedusaService`:
  `class BlogModuleService extends MostraService({ Post, Tag, Category }) {}`. `MostraService(models)`
  calls `MedusaService(models)` and returns a subclass of its class. Every host uses it from now on, so
  the plugin can change how the host's service reads or writes in a later version without another step
  in the host. This changes main spec D23.
- **A draft related document is left out in the same read, through Query's context.** The step passes
  `context: QueryContext({ mostra: { populateWhere } })`, with one condition per relation it reads, such
  as `{ recipes: { mostra_status: "published" } }`, in MikroORM's object form (Finding 6). `MostraService`
  overrides every `list` and `listAndCount` method the class of `MedusaService` has on its prototype, so
  it needs no model's name. Each override takes `mostra` out of `filters.context`, adds its conditions to
  `config.options.populateWhere`, and calls the generated method. Without `mostra` in the context, it
  calls the generated method as it is, so the Admin's reads, the writes and a host's own reads do not
  change. One `query.graph` per read, and no second read of the target.
- **A related document is published in every store read,** the draft preview of
  [sub-draft-read](../2026-11-06-sub-draft-read.md) included, as its Target Behavior says. The root's status
  stays each read's own: the store's routes read published documents, the preview a draft, the Admin any.
  The step builds the condition, and `MostraService` passes on what it gets without knowing a status, so
  another rule later changes the step only.
- **The docs say a host's module service extends `MostraService`, and what it does:** it lets the store
  leave out a draft related document in the same read, and lets a later version of the plugin change the
  service's reads without a step in the host. The plugin does not check at start that the host's service
  extends it.
- **A related document answers what `allowed` and `fields` let through,** as the single document does: its
  media fields with their records and its rich text fields as documents. A hidden field stays out
  whatever `allowed` holds, and so does an area, whose blocks sit two levels down.
- **The store answers `mostra_status` by default, and the authorship when `fields` names it** (user,
  2026-12-19), on a document and a related document alike. The prefix `mostra_` reserves a name for the
  plugin and says nothing of what the store answers. `mostra_created_by` and `mostra_updated_by` hold Admin
  user ids, so a client gets them only by naming them, as Payload keeps `createdBy` and `updatedBy` out of
  its API. A block's own columns, such as `mostra_rank`, stay out, as the answer's order and nesting carry
  them.
- **A relation's filter takes the target's own flag,** with no key of its own: a relation's object takes the
  fields the target collection marks `store: { filterable: true }`, and `id` with `$exists: true`. An
  inverse relation, such as a tag's `recipes`, has no field of its own and is filtered the same way. D20
  holds, as each key of the object is a field the target opted in.
- **The route's tests add a relation's paths through a test plugin** in `integration-tests/`, whose
  middleware on `/store/cms/*` sets `req.allowed`, as a host's does. It is test code only and never ships
  (Finding 8).

### Alternatives Considered

- **`populateWhere` in `pagination.options`.** Rejected (user, 2026-12-19): it reaches `FindConfig.options`
  only because Query spreads `pagination` into the root's arguments. No type and no doc names it, and the
  key says paging.
- **A wrapper, `withMostraStore(MedusaService({ ... }))`.** Rejected (user, 2026-12-19) for
  `MostraService`, which does the same and reads as Medusa's own base.
- **The host overrides each `list` and `listAndCount` method itself,** as Medusa's docs show for one
  model. Rejected: two methods per model in every host, and a model left out answers drafts.
- **The plugin patches the host's service at start.** Rejected: it changes a class the host owns without
  a trace in the host's code, which no Medusa module does.
- **A second `query.graph` of the target collection.** Rejected (user, 2026-12-19): one read per request.
- **Drafts dropped from the rows after the read.** Rejected (user, 2026-12-19): the database returns no
  draft at all.
- **The plugin puts a relation's paths in the collection's `allowed`,** as Medusa's product list lists
  `tags.value`. Rejected (user, 2026-12-19): a host adds them through `req.allowed`.
- **Query's shape in the workflow's `filters`,** built by the schema's `transform` as in Medusa's product
  list. Rejected (user, 2026-12-19): a host that runs the workflow keeps the store's filters.
- **400 for an unknown key inside `$and`, `$or` or a relation's object.** Rejected (user, 2026-12-19):
  dropped, as Medusa drops it.
- **A check at start that the host's module service extends `MostraService`.** Rejected for now (user,
  2026-12-19): the docs say so instead.
- **A config key per relation, `store: { relations: { <relation>: { filterable: true } } }`.** Rejected
  (user, 2026-12-19): one flag, the target field's `filterable`, says what a filter takes. No headless CMS
  has such a key, and Payload filters through a relation by the target's own rules.
- **A related document without media and rich text.** Rejected (user, 2026-12-19): it answers what the
  single document answers.
- **An area in a related document.** Left out (user, 2026-12-19): its blocks are two levels below the
  root, and a list that reads areas is held to 50 documents.

## Data Model and Persistence

No model, table or migration changes. The test module's service extends `MostraService` in place of
`MedusaService`, which changes no table.

## Contracts

All additive but `MostraService`. The contract changes freely until a project depends on a published
version (`packages/cms/AGENTS.md`, "Plugin Contract"), and the first host uses the plugin through yalc.

- **`MostraService(models)`,** exported from the package root beside `collectionColumns`. It takes what
  `MedusaService` takes and returns a class with the same generated methods and types. A host's module
  service extends it, and the docs say what it does (Proposed Solution).
- **Query context of the plugin:** `context: QueryContext({ mostra: { populateWhere } })`, read only by
  `MostraService`. Internal: a host does not build it.
- **Store API, columns:** `defaults` add `mostra_status` to `id`, `mostra_published_at`, `updated_at`,
  `metadata` and the public fields. `allowed` adds `mostra_created_by` and `mostra_updated_by` to them.
- **Store API, `fields`:** a path `<relation>.<field>` or `*<relation>` of a relation to a registered
  collection, once a host's middleware adds it to `req.allowed` (`<relation>.<field>`, or `<relation>` for
  `*<relation>`).
  - The answer holds the relation under its name: a document or `null` for a `belongsTo`, a list for a
    `hasMany` or a `manyToMany`, published documents only.
  - A related document holds `id`, `mostra_status`, `mostra_published_at` and `updated_at`, and the
    columns named, the authorship included. `*<relation>` names the target's default columns.
  - A media field answers its record and a rich text field its document, as on the single document.
  - A related document holds no hidden field, no area and no key of ids of its own,
    whose ids sit one more relation down. A path to any of them is dropped, as is a path deeper than one
    level.
  - A relation to a collection with `store: false` answers nothing: every path to it is dropped.
  - A path outside the map, such as a host's module link, passes as today.
- **Config:** no new key. `store: { filterable: true }` also takes a `date` field.
- **Store API, filters of the list:**
  - `$and` and `$or`, each a list of the list's filters.
  - A filterable `date` field takes a value, a list, or `$eq`, `$ne`, `$in`, `$nin`, `$gt`, `$gte`, `$lt`
    and `$lte`: the comparisons of Medusa's `createOperatorMap`. Its text operators, such as `$like`, and
    any other operator answer 400, as a date column cannot take them.
  - A relation of the map takes an object under its name: the fields its target marks filterable, but
    no key of a `manyToMany` of the target, `$and`, `$or`, and `id` with `$exists: true` only:
    `?recipes[id][$exists]=true`, `?recipes[status]=tested`.
  - An unknown key answers 400 at the top level, and is dropped inside `$and`, `$or` or a relation's
    object. `$exists` with any value but `true` answers 400.
- **`listPublishedCmsDocumentsWorkflow`:** `filters` takes the same shape in the store's shape, without
  the route's check. The step adds `mostra_status: "published"` to the object of every relation of the
  map, over the caller's value.

## Performance and Cache

- One `query.graph` per read. A relation's filter runs in SQL when every hop is a relation of the host's
  module, so `count` and pages come from the database (`sub-relations`, Phase 4a). Its tests check it
  again for `$exists` and for a tag of two recipes.
- `populateWhere` loads the related rows of one level only. The store relations limit, a depth, already
  bounds the paths (Finding 3).
- Query's cache key holds `context`, so a read with relation paths and one without do not share an
  entry (Finding 6).
- `clear-cms-cache` also clears the collection tag of each collection that has a relation to the
  collection written. That covers a list filtered by a relation and a read whose relation found only
  drafts, neither of which carries a tag of the target (Finding 7).

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A tag of one published and one draft recipe, read with `fields=+recipes.title` | the published recipe only, and the tags' `count` and pages as without `fields` | HTTP test (P1a.2) |
| A recipe whose `related_recipe` is a draft, read with `related_recipe.title` | `related_recipe: null`, and `related_recipe_id` as stored | HTTP test (P1a.2) |
| A deleted related recipe | left out, as Medusa's soft delete filter keeps it out of a populated relation | HTTP test (P1a.2) |
| `tags.name` | each tag with `id`, `name`, `mostra_status`, `mostra_published_at` and `updated_at` | HTTP test (P1a.3) |
| A single document with and without `fields=+mostra_created_by,+mostra_updated_by` | the authorship only when named | HTTP test (P1a.3) |
| `*related_recipe` | the target's public fields, `cover` with its media record and `summary` as a document, no `notes`, no area | HTTP test (P1a.3) |
| `related_recipe.notes`, a hidden field a host's middleware allowed | dropped | HTTP test (P1a.3) |
| `tags.recipes.title`, two levels | dropped | HTTP test (P1a.3) |
| `tags.name` when the tag collection has `store: false` | dropped | unit test (P1a.3) |
| `tag_ids` read alone | every id, as today, and no context reaches the service | unit test (P1a.3) |
| `tag_ids` read with `tags.name` | the ids of the published tags, as both read one relation | HTTP test (P1a.3) |
| The single document's route with `fields=+tags.name` | the same answer as the list's | HTTP test (P1a.3) |
| A cached tag read whose only recipe is a draft, then the recipe is published | the next read answers the recipe | HTTP test (P1a.4) |
| A host's service extends `MedusaService` and a store read names a relation's path | the read fails, `context` in its `where`. A read without such a path works | by hand once in P1a.2, the symptom in the docs (P1a.5) |
| `?recipes[id][$exists]=true` on the tags | the tags with a published recipe, a tag of two recipes once, a tag of only a draft or a deleted recipe left out, `count` over two pages right | HTTP test (P1b.2) |
| `?recipes[vegan]=true` on the tags, and inside `$or` | the tags with a published vegan recipe, a draft vegan recipe left out | HTTP test (P1b.2) |
| `?recipes[foo]=1&recipes[vegan]=false` | `foo` dropped | HTTP test (P1b.2) |
| `?$and[0][tag_ids]=A&$and[1][tag_ids]=B` | only the recipes with both tags, as each item matches its own row; `tag_ids[]=A&tag_ids[]=B` answers those with either | HTTP test (P1b.2) |
| `?$and[0][labels]=quick&$and[1][status]=tested`, and a date's range split over `$and` | the recipes that match every item | HTTP test (P1b.1) |
| `?labels=quick&$or[0][...]&$or[1][...]` | the top level and `$or` both apply | HTTP test (P1b.1) |
| `?cooked_at=<date>`, `$ne`, `$in`, `$gt`, `$lte` | each comparison as Medusa's `createOperatorMap` reads it | HTTP test (P1b.1) |
| `?cooked_at[$like]=...`, `$ilike`, `$re`, `$contains`, `$foo` | 400, as a date takes comparisons only: Medusa's map takes the text operators too, and the database answered 500 | HTTP and unit test (P1b.1) |
| `?mostra_status=draft`, `?deleted_at[$exists]=true`, `?$and=1`, `?vegan[$ne]=true`, `?status[$ne]=tested` | 400 | HTTP test (P1b.1) |
| `?$or[0][mostra_status]=draft` | the status dropped, a draft left out | HTTP test (P1b.1) |
| `?recipes[mostra_status]=draft` on the tags, inside `$or`, and `?recipes[deleted_at][$exists]=true` | the keys dropped, a draft or deleted recipe left out | HTTP test (P1b.2) |
| `?$or[0][foo]=1`, `?$and[0][$or][0][status]=tested` | no filter, as `$or` keeps no item and a nested `$or` is dropped | HTTP test (P1b.1) |
| `?$or[0][recipes][vegan]=true&$or[1][recipes][status]=tested` on the tags, and the same `$or` inside `recipes` | the tags with a published recipe that matches either | HTTP test (P1b.2) |
| `?recipes[cooked_at][$gte]=...&recipes[cooked_at][$lt]=...` on the tags | the tags with a published recipe cooked in the range | HTTP test (P1b.2) |
| `?related_recipe[vegan]=true`, `related_recipe[id][$exists]=true`, `related_recipe[cooked_at][$gte]=...` | the recipes whose published `belongsTo` target matches, a draft target left out | HTTP test (P1b.2) |
| `?related_by[id][$exists]=true` | the recipes a published recipe points at, through a `hasMany`, one that only a draft points at left out | HTTP test (P1b.2) |
| `?tag_ids[]=published&tag_ids[]=drafted&tags[id][$exists]=true` | the recipe of the published tag only | HTTP test (P1b.2) |
| `recipes[id][$exists]=`, `recipes[id][$eq]=...`, `recipes[cooked_at][$gte]=yesterday`, `$or=1` | 400 | HTTP test (P1b.1, P1b.2) |
| The workflow gets `$or` and `{ tags: { id: { $exists: true }, mostra_status: "draft" } }` | the store's shape, the rule over the draft status | workflow test (P1b.2) |
| `?$or[0][status]=tested&$or[1][tag_ids]=t1` | the recipes that match either, each once | HTTP test (P1b.1) |
| `?cooked_at[$gte]=...&cooked_at[$lt]=...` | the recipes in the range | HTTP test (P1b.1) |
| `?foo=1`, `?recipes[id][$exists]=false`, `?posts[id][$exists]=true` on the tags | 400 | HTTP test (P1b.1, P1b.2) |
| `tags[id][$exists]=true` when the tag collection has `store: false` | 400, as an unknown key | unit test (P1b.2) |
| `?$or[0][foo]=1&$or[1][status]=tested` | `foo` dropped, and the item it leaves empty too, as an empty item of `$or` would match every recipe | HTTP test (P1b.1) |
| `?cooked_at[$gte]=yesterday` | 400, as a date filter takes ISO 8601 only | HTTP test (P1b.1) |
| The workflow gets `{ recipes: { mostra_status: "draft" } }` | the rule wins, a draft recipe does not count | unit test (P1b.2) |
| `tag_ids=t1` and `tags[...]` in one request | both conditions apply, joined with `$and` | unit test (P1b.2) |
| A recipe's publish after the store cached `?recipes[id][$exists]=true` | the next read answers the new tag | HTTP test (P1b.2) |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host keeps `MedusaService`, and a relation's path makes its store read fail | medium | host | The docs say to extend `MostraService` and show the symptom. Only a read with a relation's path passes `context`, so a host that adds none is not affected | a host that skips the docs |
| A Medusa bump changes how Query hands `context` to a service | low | store | Medusa documents the path. The HTTP tests of P1a.2 run on every bump (AGENTS.md) | none |
| This sub-spec and `sub-registry-flow` change the registry's preparation | low | `lib/registry/`, `lib/collection/definition/` | The main spec orders `sub-registry-flow` after this sub-spec | a rebase |

**Rollout:** a minor release, with a changeset that asks a host to extend `MostraService`. The first host
then switches its module service and adds its relation paths to `req.allowed`.

**Rollback:** a host removes its relation paths from `req.allowed`, and the store answers as before. `MostraService` changes nothing without the plugin's context, so it may stay.

## Dependencies

- [sub-relations](./2026-11-22-sub-relations.md), closed: `manyToMany`, the ids of a populated
  relation, and the filters through a pivot, on this branch.
- [sub-draft-read](../2026-11-06-sub-draft-read.md) will read related documents by the same rule.
- `sub-registry-flow` waits for this sub-spec (main spec, Implementation Order).

## Acceptance Criteria

- [ ] A tag read with `recipes.title` answers its published recipes only, and a recipe's draft
      `related_recipe` answers `null`, in one `query.graph` per read.
- [ ] A related document holds `id`, `mostra_status`, `mostra_published_at`, `updated_at` and the columns
      named, its media and rich text as on the single document, and no hidden field or area.
- [ ] The store answers `mostra_status` by default, and the authorship only when `fields` names it.
- [ ] The test module's service extends `MostraService`, and the docs say what it does.
- [ ] `?recipes[id][$exists]=true` lists the tags with a published recipe, with a right `count` over two
      pages, and follows a recipe's publish at the next read through the cache.
- [ ] `$and` and `$or` combine the filters, `cooked_at` takes `$gte` and `$lt`, and an unknown key answers
      400 at the top level only.

## Phasing

### Phase 1 - Relations in the store list on Medusa's flow

**Goal:** a blog's storefront reads posts with their category and tags, and lists the tags that have
posts, through `GET /store/cms/:collection` and Medusa's parameters.

**Prerequisites:** `sub-relations` on this branch.

**Sub-phases:**

- **1a - Related documents in `fields`:** `MostraService`, the relation map, relation paths read in one
  query with drafts left out, on the list and the single document, and the cache of related
  collections. Ends in a recipe read with its tags' names and a tag read with its published recipes.
- **1b - Medusa's shape of a filter:** `$and`, `$or`, a date's operators, a relation's object of the
  target's filterable fields with `$exists`, and the docs of the filters. Ends in the list of tags
  that have recipes.

**Exit gate:** the HTTP tests of both sub-phases pass, run after the user's yes. `yarn test:unit`,
`yarn typecheck`, `yarn typecheck:admin`, `yarn lint`, `yarn format:check` and `yarn lessons:check` pass.
Then the user's walkthrough in the test app, through the route: a recipe with its tags' names, a tag with
its published recipes, the tags that have recipes before and after a recipe's publish, and recipes
filtered with `$or` and a date. The walkthroughs that `sub-relations` left to this gate come with it: a
recipe's tags saved, published, replaced, cleared and read from the store (its Phase 3), and the store's
recipes filtered by a tag, a related recipe, a status and a label, with one value and with a list (its
Phase 4a).

## Implementation Plan

### Sub-phase 1a

1. **P1a.1 - A test plugin that plays the host's middleware**
   - **Outcome:** the test app loads a plugin from `integration-tests/plugins/test-host/`, whose
     middleware on `/store/cms/*` adds the relation paths of the tests to `req.allowed`, and runs before
     `verifyStoreQuery`.
   - **Areas:** `integration-tests/plugins/test-host/package.json`,
     `integration-tests/plugins/test-host/.medusa/server/src/api/middlewares.ts`, `medusa-config.ts`
     (`plugins`), the root `.gitignore` (an exception for the test plugin's `.medusa`).
   - **Changes:** the paths `tags.name`, `tags`, `recipes.title`, `related_recipe.title`,
     `related_recipe.notes`, `related_recipe` and `tags.recipes.title`.
   - **Verification:** an HTTP test in `store-cms-documents.spec.ts` that
     `fields=title,related_recipe.title,tags.name` reaches the step: the answer holds the related recipe,
     which only an allowed path brings, as Medusa drops any other without a 400 (Finding 2), and no tag
     names (Finding 4). Checks that the tarball holds no file of the test plugin: `yarn pack --dry-run`,
     as the plugin's source sits outside the build.

2. **P1a.2 - `MostraService` and drafts left out through Query's context**
   - **Outcome:** `MostraService` overrides every generated `list` and `listAndCount` method. The
     registry gives each collection a map of its relations to registered collections: the name, the
     kind and the target's slug. `listCmsDocumentsStep` and `getCmsDocumentStep` pass
     `context: QueryContext({ mostra: { populateWhere } })` with one condition per relation of the map
     that a path of `fields` names, and no context without such a path.
   - **Areas:** `src/lib/service/mostra-service.ts`, `src/lib/index.ts`, the relation map in
     `src/lib/collection/types/collection.ts` and `src/lib/registry/definition/prepare-registry.ts`,
     `src/workflows/cms/steps/list-cms-documents.ts`, `src/workflows/cms/steps/get-cms-document.ts`,
     `integration-tests/modules/test-content/service.ts`.
   - **Verification:** unit tests of `MostraService`: the condition added to `config.options` over what
     is there, `context` out of `filters`, a call without the plugin's context unchanged, every model's
     methods. `prepare-registry` unit tests of the map: each kind of relation, a relation to a block or
     an area left out, the `settings` singleton as a target. Then, after the user's yes, the HTTP tests
     of the first five rows of "Edge Cases", through the route. Once, by hand, the test module's service
     on `MedusaService`, to record the symptom. `yarn test:unit`, `yarn typecheck`, `yarn lint`,
     `yarn format:check`.

3. **P1a.3 - Relation paths in the store's selection and answer**
   - **Outcome:** `buildStoreSelection` reads a path to a relation of the map one level deep: the
     target's public fields, every one for `*<relation>`, and always `id`, `mostra_published_at`
     and `updated_at`. It drops any other path to that relation. `listCmsDocumentMediaStep` reads the
     media records the related documents name too, and `buildReadDocument` runs on each related document
     with its target's placement. `prepareManyToManyRead` keeps the
     relation's rows when the selection names the relation, and fills a key of ids only when the
     selection names the key. `buildStoreDocument` answers each related document with its selected
     fields.
   - **Areas:** `src/lib/document/store/build-store-selection.ts`,
     `src/lib/document/store/build-store-read-fields.ts`, `src/lib/document/store/build-store-document.ts`,
     `src/lib/document/types/store-selection.ts`,
     `src/lib/document/relations/prepare-many-to-many-read.ts`,
     `src/workflows/cms/steps/list-cms-document-media.ts`,
     `src/workflows/cms/steps/prepare-cms-store-documents.ts`.
   - **Verification:** unit tests of the three helpers and of `prepareManyToManyRead`. After the user's
     yes, the HTTP tests of the rows of "Edge Cases" marked P1a.3, on the list and the single
     document's route. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.

4. **P1a.4 - The cache of related collections**
   - **Outcome:** `clear-cms-cache` also clears the collection tag of each collection that has a
     relation to the collection written. `listRelatedCacheTags` finds them in the relation maps of P1a.2
     at each write, so the registry keeps no second list of them.
   - **Areas:** `src/workflows/cms/steps/clear-cms-cache.ts`, `src/lib/cache/list-related-cache-tags.ts`.
   - **Verification:** unit tests of the step: a write of a target, and of a collection no relation
     targets. After the user's yes, the HTTP test of a cached tag read whose only recipe is published
     after it. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.

5. **P1a.5 - The docs of related documents**
   - **Outcome:** the docs say a host's module service extends `MostraService`, what it does, and the
     symptom without it. They describe related documents in `fields`, what a related document holds, and
     the paths a host adds to `req.allowed`.
   - **Areas:** `docs/models.md`, `docs/getting-started.md`, `docs/store-api.md`,
     `docs/relationships.md`.
   - **Verification:** every link and anchor resolves, and each example matches the exported types.
   - **Order:** after the exit gate of 1a, with the docs of 1b, as the tests and the walkthrough need no
     docs (user, 2026-12-19).

**Exit gate of 1a:** the unit and HTTP tests of P1a.1 to P1a.4 pass, and the user reads a recipe with its
tags' names and a tag with its published recipes in the test app.

### Sub-phase 1b

1. **P1b.1 - A date's operators, and `$and` and `$or` on the collection's own fields**
   - **Outcome:** a filterable `date` field takes the comparisons of Medusa's `createOperatorMap()`,
     in a strict object of its own. The list's filters go
     through `applyAndAndOrOperators` as a plain object, and the list's schema is strict after it, so an
     unknown key answers 400 at the top level and is dropped inside `$and` and `$or` (Finding 1).
     `buildStoreFilters` builds each item of `$and` and `$or` as it builds the top level, and leaves out
     an item the schema emptied, as an empty item of `$or` would match every document. A date's value
     is ISO 8601, so a malformed one answers 400 before the database.
   - **Areas:** `src/lib/collection/constants/store-query.ts` (`STORE_FILTER_KINDS`),
     `src/lib/collection/utils/build-field-filter.ts` or a store filter of its own, as the Admin list
     filters no date, `src/lib/collection/store/prepare-store-query.ts`,
     `src/lib/collection/store/build-store-filters.ts`, the test config (`cooked_at` filterable).
   - **Verification:** unit tests of `prepareStoreQuery`'s schema and of `buildStoreFilters`. After the
     user's yes, the HTTP tests of the rows of "Edge Cases" for `$or`, the date range, `?foo=1` and a key
     dropped in `$or`. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.

2. **P1b.2 - A relation's object**
   - **Outcome:** the list takes an object under the name of each relation of the map whose target has
     `store` on: the target's filterable fields without its keys of a `manyToMany`, `$and`, `$or`, and
     `id` with `$exists: true` only. Its schema is plain, so an unknown key inside is dropped. A relation
     to a collection with `store: false` takes no object, so its name answers 400 as an unknown key. The
     schema needs the target's prepared fields (Finding 5), so `storeQuery` is built in
     `prepareRegistry` once every collection is prepared, not in `prepareCollection`.
     `buildStoreFilters` builds a relation's object with the target's own filters, then sets
     `mostra_status: "published"` and `deleted_at: null` over the caller's value. A key that two
     conditions take, `tags` from `tag_ids` and from the relation's object, goes into `$and` with both.
     Medusa turns off
     MikroORM's `autoJoinRefsForFilters` (`@medusajs/utils`, `dal/mikro-orm/mikro-orm-create-connection.js:81`),
     so the soft delete filter may not reach a relation in the `where`. The HTTP test of a deleted recipe
     checks it.
   - **Areas:** `src/lib/collection/store/prepare-store-query.ts`,
     `src/lib/collection/store/utils/build-relation-filter.ts` and `build-field-filters.ts`,
     `src/lib/collection/store/list-relation-filters.ts`, `src/lib/collection/store/prepare-store-queries.ts`,
     `src/lib/collection/definition/prepare-collection.ts`, `src/lib/registry/definition/prepare-registry.ts`,
     `src/lib/collection/store/build-store-filters.ts`, `src/workflows/cms/steps/list-cms-documents.ts`.
   - **Verification:** unit tests of the relation's schema, of `buildStoreFilters` (the rule over the
     caller's value, `tag_ids` and `tags[...]` joined with `$and`, an object inside `$or`) and of
     `prepareRegistry`. After the user's yes, the HTTP tests of the remaining rows of "Edge Cases" marked
     Phase 1b. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.

3. **P1b.3 - The docs of the filters**
   - **Outcome:** `docs/store-api.md` describes `$and`, `$or`, a date's operators and a relation's object,
     and `docs/relationships.md` the tags that have posts.
   - **Order:** after the exit gate of 1b, with P1a.5.

## Short Tracker

- `done` - Sub-phase 1a / P1a.1: the test plugin that plays the host's middleware
- `done` - Sub-phase 1a / P1a.2: `MostraService` and drafts left out through Query's context
- `done` - Sub-phase 1a / P1a.3: relation paths in the store's selection and answer
- `done` - Sub-phase 1a / P1a.4: the cache of related collections
- `done` - Sub-phase 1b / P1b.1: a date's operators, and `$and` and `$or`
- `done` - Sub-phase 1b / P1b.2: a relation's object
- `done` - P1b.3: the docs of the filters, with P1a.5
- `done` - P1a.5: the docs, with the docs of 1b

## Short Changelog

- 2026-12-19 - Written in place of the stopped `sub-store-relations`, after the store list route's flow
  was traced against Medusa's product list (user).
- 2026-12-19 - A relation's filter takes the target field's flag, with no key of its own, and a related
  document answers its media and rich text (user).
- 2026-12-19 - P1a.3: a related document leaves out its own keys of ids, and a relation to a collection
  with `store: false` answers nothing.
- 2026-12-19 - The store answers `mostra_status` by default and the authorship when `fields` names it, on
  a document and a related document (user).
- 2026-12-19 - P1a.4: the collections related to the one written come from the relation maps at each
  write, not from a list in the registry, as the maps already hold them.
- 2026-12-19 - Sub-phase 1b written in detail: `storeQuery` moves to `prepareRegistry`, and a relation's
  rule adds `deleted_at: null`.
- 2026-12-20 - P1a.3, P1a.4, P1b.1 and P1b.2 done: their unit, HTTP and workflow tests pass.
- 2026-12-20 - P1a.5 and P1b.3 done: the Store API page explains related documents, the JS SDK client,
  and the filters, after the shape of Medusa's Store API reference, and a changeset asks a host to
  extend `MostraService`.
- 2026-12-20 - A date filter takes the comparisons only, as the text operators of Medusa's
  `createOperatorMap` answered 500 on a date column and an unknown operator was dropped.
- 2026-12-20 - Closed. Released in `@mostrajs/cms` 0.4.2.
