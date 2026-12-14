# One Prefix for the Plugin's Names in Content

**Date:** 2026-12-07
**Status:** done
**Task:** MOS-44
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md) (D4, D7),
[sub-table-prefix](./2026-12-06-sub-table-prefix.md), [sub-model-columns](./2026-12-06-sub-model-columns.md)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-07-sub-column-prefix.md`

## TLDR

Everything the plugin puts among a host's own fields starts with `mostra_`, whether it is a column or only a key of
an answer: `status` becomes `mostra_status`, `rank` becomes `mostra_rank`, and `block_type` becomes
`mostra_block_type`. All of it changes in one release, so a host has one rule and no exceptions. The prefix is
reserved, so a name the plugin adds later never meets a host's own. Each host renames its columns in a migration
that keeps the data, and the plugin renames `block_type` in the stored versions.

## Decisions

User, 2026-12-07:

- **The prefix is `mostra_`,** the one the tables have, with no package name after it.
- **It covers everything the plugin puts among a host's fields, in one release:** the columns in the models, and the
  keys the plugin adds to a document or a block in a request or an answer. There is no period with old names for
  today's and new names for later ones. This replaces the earlier decision to leave out the keys that are no
  columns: a later key about one block has to sit in that block, where only the prefix keeps it apart.
- **The APIs use the names of the columns.** A storefront reads `mostra_published_at`.
- **The release is a minor, `0.3.0`, and is called breaking.** The package is public on npm, and nobody can tell which
  projects use it. A host on `^0.2.4` would get `0.2.5` with an ordinary update and lose its CMS. `0.3.0` is outside
  that range. This is an exception to "Until a project depends on a published version" in `packages/cms/AGENTS.md`.
- **`area_id` becomes `mostra_area_id`.** Medusa names this column after the relation, so the relation `area`
  becomes `mostra_area`.

Proposed with them, and approved by the user on 2026-12-07:

- **The relation `areas` of a collection becomes `mostra_areas`.** It holds no column, but the plugin fixes its
  name in the model too. The config key `areas` does not change.
- **`base_version` becomes `mostra_base_version` in the bodies of the Admin API.** A save sends it among the
  document's fields. Publish, restore and discard take the same name.

**Names in the models**

| Model | Today | New |
|---|---|---|
| A collection | `status`, `published_at`, `created_by`, `updated_by` | `mostra_status`, `mostra_published_at`, `mostra_created_by`, `mostra_updated_by` |
| A collection with areas | relation `areas` | relation `mostra_areas` |
| A block type | `rank`, relation `area` with `area_id` | `mostra_rank`, relation `mostra_area` with `mostra_area_id` |
| The area model | `name`, `parent_id` | `mostra_name`, `mostra_parent_id` |

**Keys that are no columns**

| Where | Today | New |
|---|---|---|
| A block, in every API, a save and a stored version | `block_type` | `mostra_block_type` |
| A block, in the Admin API | `allowed` | `mostra_allowed` |
| A document, in the Admin API | `has_unpublished_changes` | `mostra_has_unpublished_changes` |
| A document, in the list of the Admin API | `published_version` | `mostra_published_version` |
| The body of a save, a publish, a restore and a discard | `base_version` | `mostra_base_version` |

**What keeps its name**

- The names a host chooses: the owner column, such as `page_id`, and the relations from the area model to its
  collections and block types.
- `id`, `created_at`, `updated_at` and `deleted_at`, which are Medusa's, and `metadata`, which the host writes.
- The keys beside a document, such as `latest_version`, `limit` and `count`, because no field of a host is there.
- The columns of `mostra_cms_version`. The table has the prefix, and no host adds columns to it. A version in
  the Admin API keeps `status` and `created_by`.

## Problem

The plugin and the host write columns into the same model. When a later version needs a new column, a host can
already have one of that name. `sub-publish-schedule` plans `publish_at`, for example. If the types match, the
plugin would overwrite the host's content. If the column is a field, the plugin would refuse a config that
worked before the upgrade. The docs cannot warn about names that are not known yet.

A key the plugin adds to an answer has the same problem. Today a block's own column `block_type` would be replaced
in every answer, and could not be saved, because the plugin reads that key as the type of the block.

## Current State and Evidence

**The plugin**

- `packages/cms/src/lib/collection/constants/document-columns.ts`, `block/constants/block-columns.ts`,
  `area/constants/area-columns.ts` and `document/constants/tree-columns.ts` - the names as constants.
- `packages/cms/src/lib/document/`, `src/workflows/cms/`, `src/api/admin/cms/` and `src/admin/cms/` - the names as
  literals.
- `packages/cms/src/workflows/cms/types/document.ts` - `DocumentRow` takes any column as `unknown`. So TypeScript
  does not report a place that still reads `document.status`.
- `packages/cms/src/lib/collection/validate-table-columns.ts` - a table compares the names of fields and system
  columns in one list. `constants/table-filters.ts` refuses a filter on a field named `status`, because the table
  keeps its own `status` in the URL.
- `packages/cms/src/workflows/cms/steps/prepare-cms-version-snapshot.ts` - a snapshot holds fields, areas, and the
  `id` and `block_type` of each block, at any depth. It holds none of the renamed columns. Rich text is stored in it
  as a document, and other texts as strings.
- `packages/cms/src/lib/document/build-document-areas.ts` and `workflows/cms/utils/build-admin-document.ts` - write
  `block_type`, `allowed`, `has_unpublished_changes` and `published_version` over the row. No check refuses a
  column of that name.
- `packages/cms/src/api/admin/cms/collections/[collection]/documents/[id]/route.ts` - takes `base_version` out of the
  body and saves the rest as the document.

**The release.** `sub-table-prefix` went out in `0.2.4` on 2026-12-06. That is the last version.

**The hosts.** The first host and the demo host have content in these columns. Both take the plugin through yalc.

**The generated migration can lose data.** `detectColumnRenamings` in `@mikro-orm/knex`
`schema/SchemaComparator.js` makes a rename only when one removed and one added column fit each other.
`created_by` and `updated_by` have the same type, so each new column fits both. So `db:generate` drops
the two old columns and adds two empty ones, as the test module's `Migration20261207092407.ts` shows. It renames the
other columns, unless a model gets its own `status` in the same step.

**Names Medusa derives from a column,** from the demo host's migrations and snapshot: the foreign key
`content_block_hero_area_id_foreign` and the index `IDX_content_block_hero_area_id`. The check of an enum has no
name in the migration. `sub-table-prefix` found that Postgres names it `<table>_status_check`.

## Target Behavior

- In a host's model, the plugin reads and writes only `mostra_` columns, the `id`, Medusa's timestamps, the
  fields of the config, `metadata` and the owner column.
- A host can have fields named `status`, `rank`, `name` or `created_by`, and can filter and order by them.
- The plugin refuses a model with a `mostra_` column or relation that it does not know on that kind of model.
- A host can have columns named `block_type` or `allowed`.
- A version saved before the upgrade opens, compares and restores as before.
- After a host's migration, every document keeps its status, dates, authors and versions, and every area keeps its
  blocks in their order.

## Proposed Solution

### Names

**A name that stands among a host's fields, or that returns, selects, filters or orders by a column, has the
prefix.** No code translates between two names. The tables of "Decisions" give the names. The places below follow
from them:

| Place | Today | New |
|---|---|---|
| Store API answer, `fields` and `order` | `published_at` | `mostra_published_at` |
| Admin API document | `status`, `published_at`, `created_by`, `updated_by` | the new names |
| Admin API list, query parameter | `status=published` | `mostra_status=published` |
| Table config | `{ system: "status" }`, `{ system: "published_version" }`, `defaultSort: { column: "status" }` | `{ system: "mostra_status" }`, `{ system: "mostra_published_version" }`, `defaultSort: { column: "mostra_status" }` |
| The document the workflows return, and the hooks get | `document.status` | `document.mostra_status` |

**An argument or an event of the plugin is not a column, so it stays:** the `status`, `actor_id` and
`base_version` a workflow takes, and the `status` in the data of `cms.document.created` and
`cms.document.updated`. No name of a host stands beside them.

### Reserved prefix

| File in `packages/cms/src/lib/` | Holds |
|---|---|
| `config/constants/reserved-prefix.ts` | `RESERVED_PREFIX = "mostra_"`, in place of `RESERVED_TABLE_PREFIX` in `registry/constants/table-prefix.ts` |
| `area/constants/area-relations.ts` | `AREAS_RELATION` and `AREA_RELATION`, the fixed names of the two relations |
| `model/validate-column-names.ts` | `validateColumnNames(...)`, called by `prepareCollection`, `prepareBlock` and `prepareAreaModel` |

The prefix sits in `config/`, because `area/` and `model/` use it too and come before `registry/`.

`validateColumnNames` reads the description of each model, with its relations and foreign keys. It refuses a
`mostra_` name that is not in the table of the models for that kind of model. An area whose name starts with
`mostra_` is refused too. This replaces the check of an area named `areas`, which becomes a free name. No list of
single reserved names is left.

### Later names

- Any name the plugin adds among a host's fields has the prefix, a column or not.
- New data goes to a table of the plugin first, as versions do. The host's model then does not change.
- A column goes to the host's model only when a list filters or orders by it.
- The config requires such a column only when the host turns its feature on.

### Alternatives Considered

- **The prefix only for later columns** (rejected by the user, 2026-12-07): a host would learn two rules, and
  `status` and `rank` would stay taken.
- **Today's names in the APIs** (rejected by the user, 2026-12-07): the plugin would translate names in `fields`,
  `order`, filters and answers, and a host's field `status` would still meet the plugin's.
- **`block_type` and the other added keys kept, and refused as names of a host's columns:** the rule would have
  exceptions, and a later key would be a new name to refuse in an upgrade (user, 2026-12-07).
- **New keys only beside the document:** a key about one block has to sit in that block.
- **`cms_` or a bare `_` as the prefix:** `cms_` is a likely name in a host, and `_` does not say whose the column
  is.
- **The plugin renames the columns itself, in its own migration:** it does not know the host's tables there, and
  the snapshot of the host's module would not match.
- **Both names accepted for a time:** every read and write would need two paths, and the old names would stay taken.
  A host that cannot upgrade yet stays on `0.2.x`.
- **A patch, `0.2.5`:** it would reach a host that did not choose it.
- **The plugin's migrations merged into one:** Medusa knows a migration by its file name, so a database that ran the
  old ones would run the merged one too. The user rejected this for the table as well (2026-12-06).

## Data Model and Persistence

### Stored versions

A new migration of the plugin renames the key in `mostra_cms_version`:

```sql
update "mostra_cms_version"
set "snapshot" = replace("snapshot"::text, '"block_type":', '"mostra_block_type":')::jsonb
where "snapshot"::text like '%"block_type":%';
```

`down` does the reverse. A text an editor wrote is safe: inside a JSON string every quote is escaped, so the pattern
matches keys only. This was checked in Postgres 16, as P1a.2 says. A collection that has a field of its own named
`block_type` would have that key renamed too. Neither known host has one. After the upgrade a host may add such a
field, and `down` is then safe only for versions saved before it.

The migration is written by hand, as an exception to "Never create or run migrations" that the user permitted on
2026-12-07. The model does not change, so the snapshot file of the module does not either.

### Content models

Each host changes its content module:

1. Back up the database.
2. Change the models: columns, relations, `mappedBy`, cascades, and the columns in `.indexes()`.
3. Run `npx medusa db:generate <module>`, which also updates the snapshot.
4. Replace the statements of the generated migration with renames, in `up` and, backwards, in `down`.
5. Run `npx medusa db:migrate` in the same deploy as the upgrade.

```sql
-- each collection
alter table "content_page" rename column "status" to "mostra_status";
alter table "content_page" rename column "published_at" to "mostra_published_at";
alter table "content_page" rename column "created_by" to "mostra_created_by";
alter table "content_page" rename column "updated_by" to "mostra_updated_by";
alter table "content_page" rename constraint "content_page_status_check" to "content_page_mostra_status_check";

-- each block type
alter table "content_hero" rename column "rank" to "mostra_rank";
alter table "content_hero" rename column "area_id" to "mostra_area_id";
alter table "content_hero" rename constraint "content_hero_area_id_foreign" to "content_hero_mostra_area_id_foreign";
alter index "IDX_content_hero_area_id" rename to "IDX_content_hero_mostra_area_id";

-- the area model
alter table "content_area" rename column "name" to "mostra_name";
alter table "content_area" rename column "parent_id" to "mostra_parent_id";
```

Postgres carries a renamed column into its indexes, their `WHERE` and the checks. An index the host named itself,
such as `IDX_content_hero_area_id_rank`, can keep its name. A rename changes only the catalog and rewrites no row.

These statements were run on 2026-12-07 in a database of their own, on the demo host's 12 tables with sample rows.
The rows, the unique index and the check on the status held after `up`, `down` and `up` again. They ran again on a
restored copy of the demo host's database, with the same result. Its own database was not touched.

## Contracts

- **Models, config, Admin API, Store API, and the documents that workflows and hooks take and return** change as
  the tables above say.
- **Errors:**
  - `collection "page": needs a "mostra_status" enum column`, from the existing check, for a model not changed yet
  - `collection "page": "mostra_rank" of ContentPage starts with "mostra_", a prefix that belongs to Mostra. Give it a name of your own`
- **Unchanged:** the routes, the workflow ids, the other inputs of the workflows, the events, the columns of a
  version, and the package's exports.
- **Version:** a minor, `0.3.0`, called breaking in the changeset and the commit message, as "Decisions" says.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A host upgrades and does not change its models | Medusa starts, and every CMS route answers `500` and names the first missing column | `prepare-registry.unit.spec.ts` |
| The models are changed, and the migration has not run | CMS reads and writes fail on a missing column, and no data changes | The changeset asks for one deploy |
| A host has its own field `status` on a collection with drafts | The form, the table, its filter and the store show the host's value, and publishing uses `mostra_status` | A test collection with such a field, in an HTTP test |
| A version saved before the upgrade is restored | It restores as before, with nested blocks | Rows compared on a copy, then the demo host |
| An editor wrote `"block_type":` in a text | The text does not change | A row with such a text, on the test database |
| A block type has its own column `block_type` | It is saved and read beside `mostra_block_type` | A test block type with such a field, in an HTTP test |
| A storefront still reads `block_type` | It finds no type and draws no block | The changeset asks for the storefront in the same deploy |
| A document has blocks nested in blocks | Each level keeps its order and its parent | Rows compared before and after the migration |
| A storefront still asks for `published_at` | The Store API answers it as any field it does not allow | `store-cms-documents.spec.ts` |
| An Admin URL saved with `status=` in it | The table opens without that filter | Accepted |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host runs the generated migration unread, and columns are dropped with their data | critical | host data | The changeset gives the renames and asks for a backup. Both hosts are migrated on a copy first. | A host that skips the release note |
| A place in the plugin still reads an old name, and TypeScript does not report it | high | publishing, block order | The search of P1a.1, and the HTTP tests of P1a.3 | A path no test covers |
| The stored versions are changed wrongly, and drafts or the history are lost | critical | versions | The statement changes one key. The rows are compared on the test database and on a copy of the demo host's. | None after the check |
| A storefront is deployed before or after the backend | high | storefront | The changeset names the change for a storefront. A storefront can read both keys for the length of the deploy. | Pages without blocks until both are live |
| Old and new instances run side by side during a deploy | medium | content | The changeset says that code and migration go together | Failed reads for the length of the deploy |
| A constraint or an index keeps its old name, and a later generated migration fails on it | medium | host migrations | The statements above rename the ones Medusa names | Constraints a host added itself |

**Rollout:** one release, `0.3.0`, with `sub-model-columns`, so a host changes its models and migrates once. The
release PR waits for both. The order is the test database, a copy of the demo host's database, the
demo host, the release, then the first host.

**Rollback:** stop the app, run `medusa db:rollback` for the host's content module and for `mostra_cms`, check that
the output names only the new migrations, and go back to the earlier models, storefront and version of the plugin.

## Dependencies

- `sub-table-prefix`, whose `validateTableNames` this spec changes. It is released.
- `sub-model-columns` comes after this spec and returns the new names.

## Acceptance Criteria

- [ ] The plugin's code reads and writes a host's model only under the new names.
- [ ] The Store API and the Admin API return the new names, and `fields`, `order` and the status filter take them.
- [ ] A collection with its own field `status` saves, publishes, filters and reads it.
- [ ] A block type with its own field `block_type` saves and reads it.
- [ ] A `mostra_` name the plugin does not know is refused, with its message.
- [ ] Every stored version has `mostra_block_type` in each block, and is otherwise equal.
- [ ] On a copy of the demo host's database, every status, date, author, area and block order is equal before and
      after the migration, and after `down` and `up`.
- [ ] The docs state the rule and the list of names. The release note gives the steps of the upgrade.
- [ ] The release is `0.3.0`, and its note starts with the breaking change.

## Phasing

### Phase 1 - One prefix

**Goal:** a name of the plugin and a name of a host never meet.

**Prerequisites:** this spec approved.

- **1a - Names.** The plugin and its test app work under the new names.
- **1b - Reserved prefix.** The plugin refuses a name that is its own.
- **1c - Docs and rules.**
- **1d - Demo host.** Its content survives the migration.

**Exit gate:** the acceptance criteria hold, the gate of `SDLC.md` passes, and the user has run the integration
tests. The release also waits for `sub-model-columns`.

## Implementation Plan

### Sub-phase 1a - Names

1. **P1a.1 - Rename in the plugin**
   - **Outcome:** the backend, the Admin and the test models use the new names.
   - **Areas:** `packages/cms/src/lib/`, `src/workflows/cms/`, `src/api/admin/cms/`, `src/admin/cms/`,
     `packages/cms/integration-tests/`, and the unit tests
   - **Changes:** the names of "Decisions" and "Names", in one step, because the Admin, the APIs and the models
     read each other. `validateTableNames` finds the area model through the new relations.
   - **Verification:** `yarn typecheck`, `yarn typecheck:admin`, `yarn lint` and `yarn test:unit`. A search for each
     old name in `packages/cms/src` leaves only versions, events, arguments of workflows and texts. Each hit is
     read.
   - **Verified:** its checks pass (2026-12-07).

2. **P1a.2 - Stored versions**
   - **Outcome:** versions saved before the upgrade have the new key.
   - **Areas:** `packages/cms/src/modules/cms/migrations/`
   - **Changes:** the migration of "Stored versions", with the user's permission.
   - **Verification:** on a database of its own on the Postgres of `docker-compose.test.yml`: versions with nested
     blocks, an empty area and a text that holds `"block_type":`, compared after `up`, `down` and `up`.
   - **Verified:** the migration ran in Postgres 16: nested blocks renamed, a text with `"block_type":` unchanged,
     and the rows equal after `down` (2026-12-07).

3. **P1a.3 - Test database**
   - **Outcome:** proof on a database.
   - **Areas:** `packages/cms/integration-tests/modules/test-content/migrations/`
   - **Changes:** the user runs `yarn test:db:generate`. The test module has no data to keep, so its generated
     migration can drop and add columns.
   - **Verification:** the user runs `yarn test:integration:http` and `yarn test:integration:modules`.
   - **Verified:** all 228 HTTP tests and 5 module tests pass (user). Two HTTP tests that were out of date before
     this spec are fixed: `module-names.spec.ts` left out the required `notes`, and `admin-cms-collections.spec.ts`
     had an old list of the default rich text features.

### Sub-phase 1b - Reserved prefix

1. **P1b.1 - `validateColumnNames`**
   - **Outcome:** `validateConfig` and the CMS routes refuse a name that belongs to the plugin.
   - **Areas:** `packages/cms/src/lib/registry/`, `packages/cms/src/lib/area/prepare-areas.ts`
   - **Changes:** the files of "Reserved prefix", and the call in `prepareRegistry`.
   - **Verification:** `validate-column-names.unit.spec.ts` covers each kind of model, a relation, a foreign key, an
     area, and the names that are free now: `status`, `rank`, `name`, `block_type` and an area `areas`.
   - **Verified:** its checks pass (2026-12-07).

2. **P1b.2 - A host's own `status` and `block_type`**
   - **Outcome:** proof that the freed names work.
   - **Areas:** `test-recipe.ts`, `test-tip.ts`, `cms-config.ts`, and `admin-cms-documents.spec.ts` and
     `store-cms-documents.spec.ts` in `packages/cms/integration-tests/`
   - **Changes:** a select field `status` with choices of its own, listed in the table's filters, and a text field
     `block_type` on a block type. The user runs `yarn test:db:generate` again.
   - **Verification:** the tests save, publish and read both, and filter by `status`. The user runs both files.
   - **Verified:** both files pass in the user's run of P1a.3 (user).

### Sub-phase 1c - Docs and rules

1. **P1c.1 - Docs pages**
   - **Outcome:** a host developer finds the rule and the names.
   - **Areas:** `packages/cms/docs/`: `models.md`, `blocks.md`, `relationships.md`, `getting-started.md`,
     `collections.md`, `drafts.md`, `workflows.md`, `store-api.md` and `admin-api.md`
   - **Changes:**
     - Every model, config, request and answer takes the new names.
     - `models.md` gets a section `Reserved names`: the one rule, for tables, columns, relations and keys of an
       answer, and the names in use today. It says that a host writes none of these columns from its own code.
     - The steps of the upgrade stay out of the docs (user, 2026-12-07): the changeset alone has them.
   - **Verification:** links and anchors resolve. A search for the old names finds only versions, events and
     workflow arguments.
   - **Verified:** its checks pass (2026-12-07).

2. **P1c.2 - Repository rules and specs**
   - **Outcome:** a later column follows the rule.
   - **Areas:** the root `AGENTS.md`, the active specs of `.ai/specs/cms/`
   - **Changes:** the root rule on `mostra_` covers every name among a host's fields, with "Later names".
     D4 and D7 of the main spec, and what is still to build in the active specs, take the new names,
     `sub-publish-schedule` included.
   - **Verification:** read against this spec.
   - **Verified:** read against this spec (2026-12-07).

### Sub-phase 1d - Demo host

1. **P1d.1 - Migration on a copy**
   - **Outcome:** proof that the renames keep the content.
   - **Areas:** the demo host's content module, CMS config, Admin code, content scripts and storefront, and
     a copy of its database
   - **Changes:** the five steps of "Content models", and `mostra_block_type` in the storefront and the
     scripts. The migration is written by hand only with the user's permission, as an exception to "Never create
     or run migrations". The user runs it.
   - **Verification:** the rows compared before `up`, after `up`, after `down` and after `up` again.
   - **Verified:** the demo host has the new names in its models, config, Admin hook, scripts and storefront. Its
     migration renames, in place of the generated one, which emptied the authors of 501 product pages on a copy.
     After the user ran it, every row and every version is equal to the snapshot taken before, and the Store API
     answers the homepage with its nested blocks (user).

2. **P1d.2 - Walkthrough**
   - **Outcome:** the demo host works on its own database.
   - **Areas:** the demo host, through the user's `yarn dev` and yalc
   - **Changes:** none.
   - **Verification:** the user opens a page with nested blocks, reorders them, saves a draft, publishes it, restores
     an older version, filters the table by status, and opens the page in the storefront.
   - **Verified:** the user walked through the demo host, and it works (user, 2026-12-07).

The changeset is `.changeset/mostra-name-prefix.md`, a `minor`, written early because it is the only place with the
steps of the upgrade (user, 2026-12-07). It starts with the breaking change, and gives the new names, the steps, an
example of a rename, the backup and the change in a storefront. The first host upgrades after the release, in its own
repository. Its models, its config, its Admin hook that filters pages by `status`, and its `validate` handler that
reads the status of a page change.

## Short Tracker

- `done` - Phase 1, released in 0.3.0

## Short Changelog

- 2026-12-07 - Skeleton written from the user's decision: the prefix for every column of the plugin, today's
  included.
- 2026-12-07 - Questions answered (user): the APIs use the names of the columns, keys that are no columns have no
  prefix, and everything changes in one release. Design and steps written.
- 2026-12-07 - The keys that are no columns get the prefix too (user): one rule, with no exceptions and no list of
  refused names. `base_version` found and added, and a migration of the stored versions.
- 2026-12-07 - The release is `0.3.0` and called breaking (user), as nobody can tell who uses the package.
- 2026-12-07 - Approved (user), `mostra_areas` and `mostra_base_version` included. 1a, 1b and 1c built in the plugin.
  The constants and the check sit in `config/`, `area/` and `model/`, not in `registry/`. `sub-table-prefix` was
  already released in `0.2.4`, so this release has its own changeset.
- 2026-12-07 - The steps of the upgrade are in the release note only, not in the docs (user).
- 2026-12-10 - Done: released in 0.3.0 (user). The first host's move goes to the main spec's Implementation Order.
