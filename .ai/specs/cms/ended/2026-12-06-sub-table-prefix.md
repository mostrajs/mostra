# Table Prefix of the Mostra Packages

**Date:** 2026-12-06
**Status:** done
**Task:** MOS-50
**Area:** backend
**Related:** [main-spec](../2026-11-04-main-spec.md) (D13),
[sub-config-start-check](../2026-11-21-sub-config-start-check.md)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-06-sub-table-prefix.md`

## TLDR

Every table of a Mostra package is named `mostra_<package>_<thing>`. The CMS's one table, `cms_version`,
becomes `mostra_cms_version` through a migration that renames it and keeps its rows. Query, links and the
service's generated methods follow the name, and the module key `cms` becomes `mostra_cms`, all in one
release. A host's content models cannot use the prefix: Medusa does not start when one does. The routes and
the ids stay as they are.

## Decisions

User, 2026-12-06:

- **Tables of the Mostra packages** are named `mostra_<package>_<thing>`: `mostra_cms_version`, later
  `mostra_cms_navigation`.
- **A host's models** (collections, block types, the area model) get no forced prefix, and their tables
  cannot start with `mostra_`. The docs keep `content_` in their examples.
- **The area model stays in the host**, because it has relations to the host's collections and block types.
- **One name everywhere, with no joiner config.** The model is `mostra_cms_version`, and Medusa derives the
  Query name, the link key and the generated methods from it, such as `listMostraCmsVersions`. This replaces
  the earlier decision to keep the generated methods.
- **The prefix is for tables. The rest of the code has none for now.** It also reaches what Medusa ties to
  the table's model (the model constant and its file, the service key, the generated methods, Query and link
  names) and the module key. The packages' own steps, workflows, methods, types, routes and events have no
  `mostra` in their names. Every later package follows the same rule.
- **The model constant becomes `MostraCmsVersion`**, in `models/mostra-cms-version.ts`, as the service key.
- **The service's own `createCmsVersion`, the plugin's steps and types, the API and the id prefix `cmsver`**
  do not change.
- **The module key becomes `mostra_cms`**, in the same release. The reasons are in [Module key](#module-key).
- **The migration renames, in a new version of the package.** It creates no new table and
  drops none, because that would lose the version history and the unpublished drafts. The existing
  migrations are not edited.
- **The migration is written by hand.** This is an exception to "Never create or run migrations" in the
  root `AGENTS.md`, for this one file.

## Problem

`cms_version` is a generic name in a database the plugin shares with the host, with Medusa and with other
plugins. Each table the Mostra packages add raises the chance of a clash, and nothing stops a host from
taking a name a package needs later. Medusa has no option for a table prefix, and its own tables have no
common one. A rename costs the least now, while the plugin owns one table.

The module key has the same problem. A host's own module under `cms` replaces the plugin's.

## Current State and Evidence

**The table**

- `packages/cms/src/modules/cms/models/cms-version.ts` - `model.define("cms_version", ...)` with three
  named indexes. It is the plugin's only table.
- `packages/cms/src/modules/cms/migrations/` - two migrations and `.snapshot-medusa-cms.json`. The table
  has four indexes besides its primary key. The fourth, `IDX_cms_version_deleted_at`, comes from Medusa.
- `Migration20261109122645.ts` creates the check on `status` without a name, so Postgres names it
  `cms_version_status_check`. The snapshot does not list it.

**What Medusa derives from the model's name** (`@medusajs/utils` 2.22.7)

- `dist/modules-sdk/medusa-service.js` - a generated method looks up `cmsVersionService`, from the key of
  `MedusaService({ CmsVersion })`.
- `dist/modules-sdk/loaders/container-loader-factory.js` - the container registers the service under the
  model's name. With `define("mostra_cms_version")` that is `mostraCmsVersionService`. So the key must become
  `MostraCmsVersion`, or every generated method fails on its first call. The lesson is
  [a-model-key-in-medusaservice-must-match-its-dml-name](../../../lessons/a-model-key-in-medusaservice-must-match-its-dml-name.md).
- Checked on the installed packages, with a stub in place of the database. With
  `define("mostra_cms_version")` and the key `MostraCmsVersion`, Query finds `mostra_cms_version` and
  `mostra_cms_versions` and calls `listMostraCmsVersions`. A link gets the key `mostra_cms_version_id` and
  the right method.
- The generated methods are called in `service.ts`, in five steps of `packages/cms/src/workflows/cms/steps/`
  and in tests. The service is not part of the public contract in `packages/cms/AGENTS.md`.

**Table names in Medusa** (2.22.7)

- `@medusajs/types` `dist/common/config-module.d.ts` - the project config has `databaseSchema` and
  `redisPrefix`, and no option for a table prefix.
- The migrations of the installed `@medusajs` packages create 138 tables, and none starts with `medusa_`.
  Some start with their subject, such as `cart_line_item`.

**The config check**

- `packages/cms/src/lib/registry/get-registry.ts` runs `prepareRegistry` on the first CMS request, not at
  start. `packages/cms/docs/getting-started.md`, "Config errors", says "Medusa starts with any config". A
  check in `prepareRegistry` alone therefore does not stop the start.
- `@medusajs/modules-sdk` `dist/loaders/utils/load-internal.js` and `dist/loaders/module-loader.js` - an
  error in a module's loader stops the start. The module's migrations run before any loader of it.
- `@medusajs/medusa` `dist/commands/db/run-scripts.js` - the migration scripts of `db:migrate` load the
  whole app, so a loader runs there.
- `parse().tableName` is the name as written. Medusa writes `camelToSnakeCase` of it, so
  `define("MostraPage")` creates `mostra_page`. `parseEntityName` from `@medusajs/framework/utils` answers
  the name in the database, with and without its Postgres schema.

**The pattern to follow**

- `PLUGIN_NAME_PREFIX = "mostra:"` in `packages/cms/src/lib/field/constants/built-in-options-hooks.ts`
  reserves the names of hooks and components. It was released in 0.2.3 as a patch with a behaviour change.

## Target Behavior

- Query reads the versions as `mostra_cms_version` or `mostra_cms_versions`, and not as `cms_version`.
- The container holds the plugin's module under `mostra_cms`. A host's own module under `cms` loads beside it.
- After `medusa db:migrate`, the versions are in `mostra_cms_version`, and `cms_version` is gone. Every
  row, draft and unique rule is as before.
- The next `plugin:db:generate` finds nothing to change.
- Medusa does not start when the table of a collection, a block type or the area model starts with
  `mostra_`. The error names the model and says that the prefix belongs to Mostra.
- `validateConfig` throws the same error in a host's test.
- A config with any other problem behaves as today: Medusa starts, and the CMS routes answer the error.

## Proposed Solution

### Rename

The model becomes `.define("mostra_cms_version", ...)`, and its indexes become `IDX_mostra_cms_version_*`. The
constant becomes `MostraCmsVersion`, and its file `models/mostra-cms-version.ts`. The service becomes
`MedusaService({ MostraCmsVersion })`, and the calls of its generated methods take the new names. A new
migration renames each object in place. The snapshot gets the new names by hand.

The plugin's own names stay, even where they look alike:

- the service's method `createCmsVersion`
- the steps, such as `listCmsVersionsStep` and `deleteCmsVersionsStep`, with their ids and files
- the types, such as `CreateCmsVersionInput` and `CmsVersionChangeType`

### Reserved prefix

One function, `validateTableNames(config)`, checks the tables. It has two callers:

- **`prepareRegistry`**, so that `validateConfig` and the CMS routes report the error.
- **A loader of the `cms` module**, so that Medusa stops at start.

| File in `packages/cms/src/` | Holds |
|---|---|
| `lib/registry/constants/table-prefix.ts` | `RESERVED_TABLE_PREFIX = "mostra_"` |
| `lib/registry/validate-table-names.ts` | `validateTableNames(config)` |
| `modules/cms/loaders/validate-config-tables.ts` | the loader `validateConfigTables` |
| `modules/cms/types/module-options.ts` | `CmsModuleOptions`, moved from `service.ts`, which the loader reads too |

The function reads the models of `collections` and `blocks`, and the area model through their `areas` and
`area` relations, as `findAreaModel` does. It skips a model that is not a DML model or that has no such
relation, because `prepareRegistry` reports both. So the loader adds one reason to stop the start and no
other. It compares `tableNameWithoutSchema` of `parseEntityName`.

The loader does not build the registry. Checking the whole config at start stays with
[sub-config-start-check](../2026-11-21-sub-config-start-check.md), whose loader later replaces this one.

### Alternatives considered

- **The old migrations deleted and one new migration generated.** A new install would never see
  `cms_version`. A database that already has it would get an empty table beside the old one, and the plugin
  would no longer see the history and the drafts. The package is on npm, so such databases can exist
  outside the known hosts (rejected by the user, 2026-12-06).
- **The old method names kept, with `define({ name: "CmsVersion", tableName: "mostra_cms_version" })`.** Query
  then needs a hand-written joiner config for its new name, and a link to a version loses its method. The
  version would also have two names in the code (rejected by the user, 2026-12-06).
- **A new table, a copy of the rows and a drop.** It is slower and can lose rows. A rename changes only
  the catalog.
- **A view named `cms_version` over the new table.** It keeps a host's SQL working, but it also keeps the
  generic name taken.
- **The whole config checked at start now.** It changes what happens to every invalid config, and
  `sub-config-start-check` still has open questions.

## Data Model and Persistence

`up` runs these renames, and `down` runs them backwards, in the reverse order:

| Object | From | To |
|---|---|---|
| Table | `cms_version` | `mostra_cms_version` |
| Primary key | `cms_version_pkey` | `mostra_cms_version_pkey` |
| Check | `cms_version_status_check` | `mostra_cms_version_status_check` |
| Index | `IDX_cms_version_deleted_at` | `IDX_mostra_cms_version_deleted_at` |
| Index | `IDX_cms_version_document` | `IDX_mostra_cms_version_document` |
| Unique index | `IDX_cms_version_latest` | `IDX_mostra_cms_version_latest` |
| Unique index | `IDX_cms_version_number` | `IDX_mostra_cms_version_number` |

The statements are `ALTER TABLE ... RENAME TO`, `ALTER TABLE ... RENAME CONSTRAINT` and
`ALTER INDEX ... RENAME TO`, without `IF EXISTS`. The two earlier migrations always create these objects, so
a missing one is an error to see, not to skip. A new install runs all three migrations in order.

## Contracts

- **Config:** a collection, a block type or an area model on a `mostra_` table is refused, with
  `The CMS config is invalid: collection "page": the table "mostra_page" of MostraPage starts with "mostra_", a prefix that belongs to Mostra. Give the table a name of your own`.
  A block type's path is `block "<slug>"`, and the area model's is `area`.
- **Database and Query:** a host that reads `cms_version` with its own SQL or through Query changes the name
  to `mostra_cms_version`.
- **Container:** a host that resolves `"cms"` changes the key to `"mostra_cms"`.
- **Links:** the link key is `mostra_cms_version_id`, and the linkable is `mostraCmsVersion`. No known host
  links to a version.
- **Service:** the generated methods are named after `MostraCmsVersion`. A host that calls one changes its
  name.
- **Unchanged:** the package's exports, the routes, the workflows and the `cms.document.*` events.
- **Version:** a patch, not marked breaking. The hosts known today link the package through yalc, so
  "Until a project depends on a published version" in `packages/cms/AGENTS.md`, "Plugin Contract", holds.
  If a project depends on a published version by the release, the change is a minor and is called breaking.

## Module key

**Why change it.** `mergePluginModules` in `@medusajs/utils` `dist/common/merge-plugin-modules.js` spreads
the host's modules over the plugins' modules by key. A host with a module of its own under `cms` replaces
the plugin's module, without a word. The CMS routes then resolve the host's service. `cms` is a likely
name for a host's module.

**What depends on the key**

| Part | Today | With `mostra_cms` | Effect on a host |
|---|---|---|---|
| Container | `resolve("cms")` | `resolve("mostra_cms")` | Its own code that resolves `"cms"` fails. |
| The plugin's code | `CMS_MODULE` everywhere | no change but the value | None. |
| Plugin options | the host's `plugins` entry | no change | None, as the entry names the package. |
| `modules` in `medusa-config.ts` | key `cms`, as in the plugin's test app | key `mostra_cms` | Only a host that overrides the module there. |
| Links | a link table's name holds the module key | another table name | None known. A link to a version would get a new, empty table. |
| Query | the model's name | no change | None from the key. |
| Module events | `cms.cms-version.*`, from Medusa | `mostra_cms.mostra-cms-version.*`, with the model's new name | Only a subscriber to these undocumented events. |
| Plugin events | `cms.document.*`, written in the workflows | no change | None. |
| Executed migrations | stored by file name in `mikro_orm_migrations` | no change | None. No migration runs again. |
| Snapshot | `.snapshot-medusa-cms.json` | `.snapshot-medusa-mostra-cms.json` | None. Without the file's rename, the next generate creates the table again. |
| CLI | `medusa db:rollback cms` | `medusa db:rollback mostra_cms` | A script that names the module. |
| Environment | `CMS_DATABASE_URL` and the like | `MOSTRA_CMS_DATABASE_URL` | Only a host that sets them for this module. |
| Docs | no page names the key | no change | None. |

The routes `/admin/cms` and `/store/cms`, the workflow ids, the Admin's `cms` names and the folder
`src/modules/cms/` do not depend on the key and stay.

**Why in the same release.** Neither known host resolves `cms` or links to a version, so the change costs one
constant, the test app's key and the snapshot's name. A host reads one upgrade note instead of two. After
the first host on a published version, the same change is breaking.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A document has a published version and a newer draft | Both rows stay, with the same `latest` | Rows compared before `up`, after `up` and after `down` |
| A second `latest` version, or a repeated number, is written after the rename | The unique index refuses it | An insert of each on the test database, after `up` and after `down` |
| The new code runs before the migration | Reads and writes of versions fail with `relation "mostra_cms_version" does not exist` | The changeset says to run `db:migrate` with the upgrade |
| The old code still runs after the migration | Its reads and writes of versions fail until it is replaced | Named in the rollout |
| `define("MostraPage")`, `{ name: "page", tableName: "mostra_page" }`, `"content.mostra_page"` | Refused | Unit test of `validateTableNames` |
| `mostra` without the underscore, or `content_mostra_page` | Accepted | Unit test |
| A host reads `cms_version` through Query after the upgrade | Query answers `Service with alias "cms_version" was not found.` | The changeset names the new name |
| A host has its own module under `cms` | Both modules load, and the CMS routes use the plugin's | The test app loads a second module under `cms` |
| Someone renamed the table by hand before `db:migrate` | The migration fails on the missing `cms_version` and changes nothing | Named in the rollout |
| The config is missing, or has another problem | The loader passes, as today | Unit tests of the loader and the function |
| A host already has a model on a `mostra_` table | The migrations run, then Medusa stops with the error. Pending migration scripts stop with it too, as they load the app | The changeset names the change to make |
| Postgres 18 names `NOT NULL` constraints | They keep their old names, which nothing reads (inference, as the test database is Postgres 16) | Not checked |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A generated migration creates a new table and drops the old one, and the history is lost | critical | stored versions and drafts | A hand-written rename, and a check with rows in the table | None after the check |
| The snapshot differs from the model, and a later generate repeats the change | high | the next migration | The generator run on a copy of the module finds nothing | None after the check |
| Old and new instances run side by side during a deploy | medium | saving and publishing documents | The changeset says that code and migration go together | Failed saves for the length of the deploy |
| A host's own code reads `cms_version`, or resolves `"cms"` | low | the host's reports, scripts or steps | The changeset names each change | The plugin cannot find such code |
| The snapshot keeps its old file name under the new key, and the next generate creates the table again | high | the next migration | The file is renamed with the key, and the generator is run on a copy | None after the check |

**Rollout:** one release. A host upgrades the package and runs `medusa db:migrate` in the same deploy. The
rename takes a short exclusive lock on the table and rewrites no row. The order is the test database, then
the demo host, then the release, then the first host. The hosts get the migration with the package, so
nobody renames anything in their databases by hand.

**Rollback:** stop the app, run `medusa db:rollback mostra_cms`, and check that its output names only the
new migration. Then install the previous version. The order matters, because the previous version does not
contain the `down`.

## Dependencies

- None outside this sub-spec. Phase 2 builds on Phase 1.
- `sub-autosave` adds a column to the same table. Whichever lands second starts from the other's snapshot.

## Acceptance Criteria

- [ ] With versions and drafts in the table, `up` and `down` keep every row, and the unique indexes work
  after each.
- [ ] The generator finds no difference between the model and the snapshot.
- [ ] Medusa does not start with a `mostra_` table on a collection, a block type or the area model, and the
  error names the model.
- [ ] `validateConfig` throws the same error.
- [ ] Medusa still starts with a config that has another problem.
- [ ] Query reads a version as `mostra_cms_version`, through the generated methods of the new name.
- [ ] A host's module under `cms` and the plugin run side by side.
- [ ] `cms_version` is left only in the migrations, the changelog, the changeset, the closed specs, this
  spec and its entries in the main spec.

## Phasing

### Phase 1 - Table and prefix

**Goal:** the plugin's table and its Query name carry the prefix, and no host model can take it.

**Prerequisites:** this spec approved.

**Exit gate:** the gate of `SDLC.md` passes, the migration check passes on the test database, and the user
has run the integration tests.

- **1a** - the table, the Query name and the generated methods change.
- **1b** - the prefix is reserved.
- **1c** - the rule is in the docs.

### Phase 2 - Module key

**Goal:** a host's own `cms` module and the plugin run side by side.

**Prerequisites:** Phase 1. Both phases go into one release.

**Exit gate:** the gate passes, the user has run the integration tests under the new key, the generator
finds nothing to change, and the demo host works after `db:migrate`.

## Implementation Plan

### Sub-phase 1a - Table and Query name

1. **P1a.1 - Model, service, migration and snapshot**
   - **Outcome:** the model, the service, the database and the snapshot say `mostra_cms_version`.
   - **Areas:** `packages/cms/src/modules/cms/`, `packages/cms/src/workflows/cms/steps/`,
     `packages/cms/integration-tests/http/cms/`
   - **Changes:**
     - `models/cms-version.ts` becomes `models/mostra-cms-version.ts`, with `git mv`. The rename gets a
       commit of its own when the user asks for the commits, as the root `AGENTS.md` says.
     - The model's name, its constant and its index names change, and so does the service key.
     - The generated methods take their new names in the service, the steps and the tests.
     - One new migration holds the renames of "Data Model and Persistence".
     - `.snapshot-medusa-cms.json` gets the new names.
   - **Verification:** the unit tests of the five steps and `yarn typecheck` pass. The generator, run on a
     copy of the module outside the repository, creates no migration.
   - **Verified:** its checks pass, and the generator finds no changes (2026-12-06).

2. **P1a.2 - Query test**
   - **Outcome:** proof that Query reads a version under the new name.
   - **Areas:** `packages/cms/integration-tests/http/cms/module-names.spec.ts`
   - **Changes:** a test that creates a document and reads its version with `query.graph`.
   - **Verification:** the user runs the test.
   - **Verified:** the test passes in the user's run of the integration tests (user).

3. **P1a.3 - Migration check with data**
   - **Outcome:** proof that the rename keeps the rows and the rules.
   - **Areas:** a database of its own on the Postgres of `docker-compose.test.yml`, never a host's database.
   - **Changes:** none in the repository. Run the two old migrations, and insert published versions, drafts
     and a deleted version. Run `up`, then `down`, then `up` again.
   - **Verification:** the rows are equal after each run. A second `latest` and a repeated number are
     refused after each run. `pg_indexes` and `pg_constraint` hold the expected names. The user then runs
     `yarn test:integration:modules`, and `yarn test:integration:http` for `admin-cms-documents.spec.ts`
     and `workflows/drafts-off.spec.ts`.
   - **Verified:** on the test database with data, `up`, `down` and `up` kept the rows and the rules
     (2026-12-06). The user's integration tests pass (user).

### Sub-phase 1b - Reserved prefix

1. **P1b.1 - `validateTableNames`**
   - **Outcome:** `validateConfig` and the CMS routes refuse a `mostra_` table.
   - **Areas:** `packages/cms/src/lib/registry/`
   - **Changes:** the constant, the function, and its call in `prepareRegistry` after `validateIdPrefixes`.
   - **Verification:** `validate-table-names.unit.spec.ts` covers a collection, a block type, the area
     model, the spellings of "Edge Cases", and a config with another problem. A case in
     `prepare-registry.unit.spec.ts` shows the call.
   - **Verified:** its checks pass (2026-12-06).

2. **P1b.2 - Start check**
   - **Outcome:** Medusa stops at start with the same message.
   - **Areas:** `packages/cms/src/modules/cms/`
   - **Changes:** the loader, `loaders` in `Module(CMS_MODULE, ...)`, and `CmsModuleOptions` in `types/`.
   - **Verification:** a unit test of the loader with a good config, a refused one and none. The module,
     loaded through Medusa on the test database with a refused config, fails with the message.
   - **Verified:** its checks pass (2026-12-06).

### Sub-phase 1c - Docs

1. **P1c.1 - Docs and repository rules**
   - **Outcome:** a host developer and a contributor both find the rule.
   - **Areas:** `packages/cms/docs/models.md`, `packages/cms/docs/getting-started.md`, the root `AGENTS.md`,
     `packages/cms/AGENTS.md`, the active specs of `.ai/specs/cms/`
   - **Changes:**
     - `models.md` gets a section `Table names` with the reserved prefix and its error.
     - `getting-started.md`, "Config errors", names the one error that stops the start.
     - The root `AGENTS.md` gets the naming rule of "Decisions" for every package: what takes the prefix,
       and what does not.
     - `packages/cms/AGENTS.md` no longer says that `modules/cms/` has no tables.
     - The main spec (D13), `sub-autosave` and `sub-collections-and-documents` say `mostra_cms_version`.
   - **Verification:** links and anchors resolve, and a search for `cms_version` finds only what the
     acceptance criteria allow.
   - **Verified:** its checks pass (2026-12-06).

2. **P1c.2 - Gate**
   - **Outcome:** Phase 1 is ready for the user's review.
   - **Areas:** the repository's root
   - **Changes:** none.
   - **Verification:** `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check`,
     `yarn test:unit` and `yarn lessons:check`.
   - **Verified:** the gate passes (2026-12-06).

### Phase 2

1. **P2.1 - Key and snapshot**
   - **Outcome:** the module is registered as `mostra_cms`.
   - **Areas:** `packages/cms/src/modules/cms/`, `packages/cms/medusa-config.ts`, the unit tests of
     `packages/cms/src/lib/registry/`
   - **Changes:**
     - `CMS_MODULE = "mostra_cms"`. The constant keeps its name.
     - `.snapshot-medusa-cms.json` becomes `.snapshot-medusa-mostra-cms.json`, with `git mv`.
     - The test app registers the module under `mostra_cms`.
     - `get-registry.unit.spec.ts` and `get-media-provider.unit.spec.ts` use `CMS_MODULE` in place of `"cms"`.
   - **Verification:** `yarn test:unit` and `yarn typecheck`. The generator, run on a copy of the module,
     reads the renamed snapshot and creates no migration.
   - **Verified:** its checks pass.

2. **P2.2 - A host's own `cms` module**
   - **Outcome:** proof that the two modules do not replace each other.
   - **Areas:** `packages/cms/integration-tests/modules/`, `packages/cms/medusa-config.ts`,
     `packages/cms/integration-tests/http/cms/`
   - **Changes:** a test module without models under the key `cms`, and a test that resolves both modules
     and calls a CMS route.
   - **Verification:** the user runs the new test, then `yarn test:integration:http` and
     `yarn test:integration:modules`.
   - **Verified:** the user's integration tests pass (user).

3. **P2.3 - Changeset**
   - **Outcome:** one release note says what an upgrade asks for.
   - **Areas:** `.changeset/`
   - **Changes:** a patch for `@mostrajs/cms` with three behaviour changes:
     - The table has a new name. A host runs `db:migrate` in the same deploy, and changes `cms_version` in
       its own SQL and Query calls. The generated methods of the module's service follow the name.
     - The module key is `mostra_cms`. A host that resolves `"cms"` changes the key.
     - The prefix `mostra_` is reserved. A content model on such a table needs another table name.
   - **Verification:** read against `codee-medusa-plugin-delivery`, `references/changesets.md`. The gate of
     P1c.2 passes again.
   - **Verified:** read against `references/changesets.md`, and the gate passes.

4. **P2.4 - Demo host**
   - **Outcome:** the upgrade works on a database in use.
   - **Areas:** the demo host, through the user's `yarn dev` and yalc
   - **Changes:** none in its code. The user backs up its database and runs `npx medusa db:migrate`.
   - **Verification:** the user opens a document with a history, saves a draft, publishes it and restores
     an older version.
   - **Verified:** the migration kept the demo host's 2909 versions, and saving, publishing and restoring an
     older version work there (user).

## Short Tracker

- `done` - Phases 1 and 2, released in 0.2.4

## Short Changelog

- 2026-12-06 - Written from the user's decisions. No code yet.
- 2026-12-06 - Questions answered (user): the table is renamed by a new migration, Query says
  `mostra_cms_version`, and the module key becomes `mostra_cms` in the same release.
- 2026-12-06 - No joiner config (user): the generated methods follow the model's new name.
- 2026-12-06 - The prefix is for tables and what Medusa ties to them, and the rest has none (user). The model
  constant becomes `MostraCmsVersion`.
- 2026-12-06 - Approved and built (user).
- 2026-12-06 - Checked on the demo host (user): the migration kept its 2909 versions, and saving and
  publishing a page work.
- 2026-12-10 - Done: restoring an older version works on the demo host (user).
