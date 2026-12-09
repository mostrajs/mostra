# Model Columns Helpers

**Date:** 2026-12-06
**Status:** active
**Task:** MOS-47
**Area:** backend
**Related:** [main-spec](./2026-11-04-main-spec.md) (D4, D7)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-06-sub-model-columns.md`

## TLDR

The plugin exports three functions, one per kind of model it reads: `collectionColumns()`, `blockColumns()`
and `areaColumns()`. A host spreads one into a model and gets the columns the plugin writes there. The `id`
and the relations stay in the host's model. The helpers are optional: columns written by hand work as before,
and the checks of the config do not change.

## Problem

Every collection model repeats the same four columns (D7), every block type repeats `mostra_rank`, and the area
model needs `mostra_name` and `mostra_parent_id`. A host copies them from the docs, and learns about a missing
column or a wrong type only when the plugin first reads the config. The columns carry no decision of the host:
their names and types are fixed.

## Current State and Evidence

The columns have the names that [sub-column-prefix](./2026-12-07-sub-column-prefix.md) gives them. That spec is
built first.

**The plugin**

- `packages/cms/src/lib/collection/constants/document-columns.ts` - `DOCUMENT_COLUMN_TYPES` holds the columns
  of a collection with their DML types, and `STATUSES` the choices of `mostra_status`, typed as `string[]`.
- `packages/cms/src/lib/block/constants/block-columns.ts` - `BLOCK_COLUMN_TYPES` holds `mostra_rank`.
- `packages/cms/src/lib/area/constants/area-columns.ts` - `AREA_COLUMN_TYPES` holds `mostra_name`.
  `prepare-area-model.ts` checks `mostra_parent_id` apart, as a nullable text.
- `packages/cms/src/lib/model/validate-column-types.ts` - checks the names and types in these tables. It does
  not check `nullable` or the default.
- `packages/cms/src/lib/field/validate-field-column.ts` - refuses a field on a column the plugin writes:
  `"mostra_status" is managed by the CMS, so it cannot be a field`. `prepareCollection` hands it `DOCUMENT_COLUMNS`,
  and `prepareBlock` hands it `BLOCK_COLUMNS`. The area model has no fields.
- `packages/cms/src/lib/document/build-document-schema.ts` - a save takes only fields and areas, so a request
  that sends `mostra_status` or `mostra_rank` is refused.
- `packages/cms/src/lib/index.ts` - the package root, which a host's config already imports on the server.
- `packages/cms/docs/` - `getting-started.md`, `models.md`, `blocks.md` and `relationships.md` write these
  columns in their examples.

**Medusa** (`@medusajs/utils` and `@medusajs/eslint-plugin` 2.22.7)

- `dist/dml/entity-builder.js` - `define` copies the schema it gets with a spread, so a spread in the host's
  schema is an ordinary schema.
- `dist/dml/properties/base.js` - `.index()` changes the property it is called on and returns the same object.
- The lint rule `primary-key-required` has a case for a schema with a spread.

**Checked on the installed packages,** with a prototype outside the repository:

- The columns of all three helpers parse to the same result as the columns written by hand.
- `InferTypeOf` gives the expected types, and `mostra_status` is `"draft" | "published"`.
- The types hold for a page, an area and a block type that point at each other, with their cascades and
  checks, and with indexes on `["mostra_area_id", "mostra_rank"]` and `["mostra_parent_id", "mostra_name"]`.
  They hold for a model that points at itself and for a service made with `MedusaService`, with `strict` and
  with `strictNullChecks` alone.
- The declaration file names only types of `@medusajs/framework/utils`.
- An index added to a column of a shared object reaches a model that was already defined with that object.

`db:generate` was not run. **Inference:** it creates no migration when a model changes to a helper, because
the parsed columns are the same. P1a.2 checks this.

## Target Behavior

- A model file imports the helpers from `@mostrajs/cms`.
- A model that spreads the helper of its kind passes the plugin's checks of its columns.
- Each call returns new column objects, so a change to one model never reaches another.
- A model with the columns written by hand stays valid, with no warning.
- A model that changes from one form to the other needs no migration.

## Proposed Solution

| Helper | Model | Columns | File in `packages/cms/src/lib/` |
|---|---|---|---|
| `collectionColumns()` | A collection | `mostra_status`, `mostra_published_at`, `mostra_created_by`, `mostra_updated_by` | `collection/collection-columns.ts` |
| `blockColumns()` | A block type | `mostra_rank` | `block/block-columns.ts` |
| `areaColumns()` | The area model | `mostra_name`, `mostra_parent_id` | `area/area-columns.ts` |

```ts
export const collectionColumns = () => ({
  mostra_status: model.enum([...STATUSES]).default("draft"),
  mostra_published_at: model.dateTime().nullable(),
  mostra_created_by: model.text().nullable(),
  mostra_updated_by: model.text().nullable(),
})

export const blockColumns = () => ({
  mostra_rank: model.number().default(0),
})

export const areaColumns = () => ({
  mostra_name: model.text(),
  mostra_parent_id: model.text().nullable(),
})
```

In a host:

```ts
// src/modules/content/models/content-hero.ts
export const ContentHero = model.define("content_hero", {
  id: model.id({ prefix: "cnthero" }).primaryKey(),
  title: model.text().nullable(),
  mostra_area: model.belongsTo(() => ContentArea, { mappedBy: "heroes" }),
  ...blockColumns(),
})
```

- **One rule for all three.** A helper returns the scalar columns the plugin writes on that kind of model. The
  host writes the `id`, whose prefix is its own, and the relations, which name its own models. Cascades,
  checks and indexes stay in the host's model too.
- **The names follow the config and the docs** (user, 2026-12-06): a collection, a block and an area. They
  break the verb rule of `codee-ts-code-conventions` on purpose, as `translationKey` does, because they stand
  where a model takes columns. The JSDoc of each says so.
- **Functions, not objects.** `.index()` changes a column in place, so models must not share columns.
- **Files of their own.** The files in `constants/` stay plain data and do not import the framework.
- **`STATUSES` becomes `as const`.** The helper and `validateStatusColumn` then read one list, and `mostra_status`
  keeps its literal type.
- **The return types are inferred.** A written type would repeat the columns and could widen `mostra_status`.

**Reserved names.** `sub-column-prefix` reserves the prefix. This spec adds the missing tests of the check that
refuses these columns as fields, and no new check.

### Alternatives Considered

- **One helper, for collections only:** the first draft of this spec. `mostra_rank` alone saves little typing, but a
  host would then learn two ways to write the plugin's columns. With three helpers, one rule covers every
  model, and a column added later has its place.
- **The name `defaultModelColumns`:** "default" reads as optional, and the plugin requires these columns.
  "Model" does not say which kind of model.
- **The name `documentColumns`:** the code uses it inside, but a host registers a collection.
- **Names with a verb, such as `buildCollectionColumns`:** they read as an action inside a list of columns.
- **Constant objects to spread:** models would share column objects.
- **Helpers that also add the relations:** they would take the host's models and relation names as arguments,
  and hide the part of the model a host has to understand.
- **A wrapper of `model.define`, such as `cmsModel.collection(name, columns)`:** a prototype works. It returns
  an ordinary DML model, so the types, indexes, cascades and checks hold, and a host cannot forget the columns.
  It saves one line over a helper and costs more. Medusa's lint rules for models look for `model.define`, so
  they skip such a model. The columns are not visible in the model, and a host's column of the same name is
  replaced without a TypeScript error. A wrapper can be added later on top of the helpers.

## Data Model and Persistence

The plugin's own table does not change, and a helper asks a host for no migration. The new names do, as
`sub-column-prefix` says.

The columns of a helper become part of a host's schema. If a later version adds or changes a column in one,
the host's schema changes with the package. The changeset of such a version tells the host to run
`db:generate` and `db:migrate`.

## Contracts

- **New exports of the package root:** `collectionColumns`, `blockColumns` and `areaColumns`. None takes
  arguments.
- **The returned columns are part of the public contract,** with their names, types, defaults and nullability.
- The config, the routes, the workflows and the events do not change. The change is additive. It
  goes out in `0.3.0`, the release of `sub-column-prefix`.

## Docs

The docs must make clear what a helper is and what it leaves to the host (user, 2026-12-06). They cover:

- **The columns are required, the helper is not.** `models.md` says it in a `[!NOTE]` under the table of
  "Model requirements": the plugin needs the columns, and a host adds them with the helper or by hand.
- **What each helper adds.** The table of "Model requirements" gets a column `Helper`. Every example names the
  columns in a comment above the spread:

  ```ts
  // mostra_status, mostra_published_at, mostra_created_by, mostra_updated_by
  ...collectionColumns(),
  ```

- **What a helper leaves out.** The same section says that the `id`, the relations, the cascades, the checks
  and the indexes stay in the model. `blocks.md` repeats only the relation each model needs, beside its
  example.
- **The form by hand.** The DML of every column is in a table, `.nullable()` and defaults included, so a host
  can write the columns without the helper.
- **The names are reserved** (user, 2026-12-06). The rule and its section in `models.md` belong to
  [sub-column-prefix](./2026-12-07-sub-column-prefix.md). The docs of the helpers link to it.

`models.md` also says that a new version of the plugin can change a helper's columns, and that the release
note then asks for `db:generate` and `db:migrate`.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The host writes a helper's column after the spread | The host's column wins, and the registry checks it as today | Prototype, and the existing cases of `prepare-registry.unit.spec.ts` |
| The host writes a helper's column before the spread | The helper's column wins, and TypeScript reports the repeated key (TS2783) | Prototype |
| Two models use one helper, and one column gets `.index()` | The other model has no such index | The unit test of each helper |
| A model spreads the helper of another kind | The plugin refuses the config, because the model's own columns are missing: `block "hero": needs a "mostra_rank" number column` | The existing check, `validateColumnTypes` |
| The config lists a reserved column in `fields` | The plugin refuses the config, as today: `"mostra_rank" is managed by the CMS, so it cannot be a field` | `prepare-registry.unit.spec.ts`, a case per column |
| A host's code writes a reserved column through its own service | The plugin cannot stop it, because the module is the host's | The docs |
| A helper stops matching the plugin's checks | A unit test fails | The unit test of each helper |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A later version changes a helper's columns, and a host upgrades without a migration. Reads of its content then fail on a missing column. | medium | host database | A rule in `packages/cms/AGENTS.md`: such a version says in its changeset to run `db:generate` and `db:migrate`. | A host that skips the release note. |
| A host expects `blockColumns()` or `areaColumns()` to add the relations too. | low | host models | The docs say what each helper leaves out, and the plugin's error names the missing relation. | none |
| A reader of a model does not see the plugin's columns. | low | host code | The docs list the columns of each helper. | none |

**Rollout:** one release with `sub-column-prefix`. A host that changes its models for the new names can take the
helpers in the same step.

**Rollback:** a host writes the columns by hand again, with no migration. Removing an export from a published
version is a breaking change.

## Dependencies

- [sub-column-prefix](./2026-12-07-sub-column-prefix.md), which gives the columns their names. Both go into one
  release.
- `packages/cms/docs/models.md` has an uncommitted section, "Model requirements", from the same day. P1b.1
  builds on it.

## Acceptance Criteria

- [ ] A model file imports the three helpers from `@mostrajs/cms`, and `mostra_status` has the type
      `"draft" | "published"`.
- [ ] A config whose collection, block type and area model use the helpers passes `validateConfig`, and so
      does one with the columns written by hand.
- [ ] Two calls of a helper share no column object.
- [ ] `yarn test:db:generate` creates no migration after the test models of P1a.2 change to the helpers.
- [ ] The docs use the helpers in every model, and list the columns of each helper with their DML once.
- [ ] The docs say that the columns are required and the helpers optional, and what a helper leaves out.
- [ ] The plugin refuses each of the four columns of a collection, and `mostra_rank` of a block type, as a field.

## Phasing

### Phase 1 - Helpers and docs

**Goal:** a host writes its content models without repeating the plugin's columns.

**Prerequisites:** `sub-column-prefix`, Phase 1a and 1b.

- **1a - Helpers.** The exports work, and a test model of each kind uses its helper.
- **1b - Docs.** A host developer finds the helpers in the first examples.

**Exit gate:** the acceptance criteria hold, the commands of P1b.3 pass, and the user has run the integration
test of P1a.2.

## Implementation Plan

### Sub-phase 1a - Helpers

1. **P1a.1 - The three helpers**
   - **Outcome:** the package root exports them.
   - **Areas:** the three files of "Proposed Solution",
     `packages/cms/src/lib/collection/constants/document-columns.ts`, `packages/cms/src/lib/index.ts`
   - **Changes:** the functions with their JSDoc, `STATUSES` as `as const`, and the exports.
   - **Verification:** `collection-columns.unit.spec.ts`, `block-columns.unit.spec.ts` and
     `area-columns.unit.spec.ts`, each in the `__tests__/` of its folder. Each covers:
     - the columns parse the same as the columns written by hand
     - their names and types match the plugin's table of column types, and `mostra_parent_id` is a nullable text
     - an index on a column of one call does not reach another call

     `collection-columns.unit.spec.ts` also holds the literal type of `mostra_status`, which `yarn typecheck`
     checks. `prepare-registry.unit.spec.ts` gets the missing cases of a reserved column listed in `fields`:
     `mostra_published_at`, `mostra_created_by` and `mostra_updated_by` of a collection, and `mostra_rank` of a
     block type.
   - **Verified:** its checks pass.

2. **P1a.2 - Test models on the helpers**
   - **Outcome:** proof that the helpers work with relations, areas and drafts on a database, and that they
     need no migration.
   - **Areas:** `test-recipe.ts`, `test-section.ts` and `test-step.ts` in
     `packages/cms/integration-tests/modules/test-content/models/`
   - **Changes:** `TestRecipe` takes `collectionColumns()`, `TestSection` takes `areaColumns()`, and `TestStep`
     takes `blockColumns()`, imported from `src/lib/`. The other test collections and block types keep their
     columns written by hand, and so does the area model `KitArea` of `prepare-registry.unit.spec.ts`.
   - **Verification:** `yarn typecheck` and `yarn test:unit`, whose registry tests read these models through
     `buildTestConfig`. The user runs `yarn test:db:generate`, which creates no migration,
     and `yarn test:integration:http` for `admin-cms-documents.spec.ts`.
   - **Verified:** the test models use the helpers, and the unit and integration tests pass. That a change to
     a helper needs no migration is not shown yet: the test module's migration of the same day also holds the
     new names.

### Sub-phase 1b - Docs

1. **P1b.1 - Docs pages**
   - **Outcome:** the docs use the helpers and still say what each stands for.
   - **Areas:** `packages/cms/docs/getting-started.md`, `models.md`, `blocks.md` and `relationships.md`
   - **Changes:**
     - `models.md`, "Model requirements", gets the column `Helper`, the note, and the list of what stays in the
       model and the link to the reserved names, as [Docs](#docs) says.
     - `models.md`, "Collection models", opens with `collectionColumns()`, keeps the table of the four columns
       with their DML, and says that a host can write them by hand instead.
     - `models.md`, "Migrations", says what a changed helper asks for.
     - `blocks.md` gives the DML of `mostra_name`, `mostra_parent_id` and `mostra_rank` in a table where it
       explains them, and uses `areaColumns()` and `blockColumns()` in its models.
     - Every other model in the four pages uses its helper, with the import and the comment that names its columns.
     - The first step of `getting-started.md` and the checklist in `models.md` name the helpers.
   - **Verification:** links and anchors resolve. A search in `docs/` for `mostra_published_at: model`,
     `mostra_parent_id: model` and `mostra_rank: model` finds nothing, because the tables and the text hold the DML.
   - **Verified:** its checks pass.

2. **P1b.2 - Repository rule**
   - **Outcome:** a contributor knows that the columns of a helper are a host's schema.
   - **Areas:** `packages/cms/AGENTS.md`, "Plugin Contract"
   - **Changes:** the rule of "Data Model and Persistence" on a changed column and its changeset.
   - **Verification:** read against this spec.
   - **Verified:** read against this spec.

3. **P1b.3 - Gate**
   - **Outcome:** Phase 1 is ready for the user's review.
   - **Areas:** the repository's root
   - **Changes:** none. The changeset is written when the PR is about to open, per `SDLC.md`.
   - **Verification:** `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check` and
     `yarn test:unit`.
   - **Verified:** the gate passes.

## Short Tracker

- `done` - P1a.1, P1a.2 and P1b.1 to P1b.3
- `pending` - Phase 1 exit gate: show that a change to a helper needs no migration. The next
  `yarn test:db:generate` shows it, when it creates nothing.

## Short Changelog

- 2026-12-06 - Written from the user's idea of columns a host imports into its model. No code yet.
- 2026-12-06 - One helper per kind of model, named after it (user): `collectionColumns`, `blockColumns` and
  `areaColumns` in place of `documentColumns`.
- 2026-12-06 - Taken up before `sub-config-start-check` (user). The docs mark the helpers as optional and name
  what each adds and leaves out.
- 2026-12-06 - The names of the columns are reserved for the plugin, and the docs say so (user).
- 2026-12-07 - Waits for `sub-column-prefix` (user): every column of the plugin gets the prefix `mostra_`.
- 2026-12-07 - The columns take the names of `sub-column-prefix`, and both go into one release.
- 2026-12-07 - Built, with the docs and the rule (user's approval of `sub-column-prefix`).
