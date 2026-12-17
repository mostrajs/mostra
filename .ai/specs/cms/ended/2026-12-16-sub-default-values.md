# Default values from the config

**Date:** 2026-12-16
**Status:** done
**Task:** MOS-70
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md), D27, D36, D41, D42, [sub-section-edit-mode](./2026-12-15-sub-section-edit-mode.md), [sub-singleton-areas](./2026-12-14-sub-singleton-areas.md), [sub-config-start-check](../2026-11-21-sub-config-start-check.md)

## TLDR

A field's config takes `defaultValue`, the value a new document starts with. A form shows it before the
first save, and the server writes it when a create leaves the field out. The config is its only source: a
`.default()` of the Medusa model no longer reaches a document the CMS creates. So a form always shows what a
create stores, and a singleton's form that stays open after its first save has the stored values.

This is the fix of a bug. Today a singleton's first save leaves the empty fields out, and the database writes
the model's defaults. The open form does not show them, and its next save writes `null` over them.

## Problem

A singleton has a number column `NOT NULL` with the default 3, and in another section a switch that is on by
default.

1. The editor fills in a note beside the number and saves. The database writes 3 and turns the switch on. The
   form still shows an empty number and a switch that is off.
2. The editor corrects the note and saves again. The form sends the number as `null`, and the save is refused.
   A nullable column loses its default without a word.
3. The editor changes another field beside the switch. The save turns the switch off.

A list has a part of the problem: its create form shows a required switch as off, whatever the model's default is.

## Current State and Evidence

Paths are written from `packages/cms/`.

- `src/admin/cms/document-edit-form/config.ts` - `buildCreatePayload` drops every `null`, so the columns keep
  their defaults.
- `src/admin/cms/document-edit-form/hooks/use-changed-scopes.ts` - `applyAnswer` takes the slugs and the ids of
  new blocks from the answer, and no other value.
- `src/admin/cms/common/utils/build-field-defaults.ts` - gives each field its empty value. The create form, the
  edit forms, a new block (`area-blocks.tsx`) and the cards before the first save (`route-page.tsx`) use it.
- `src/admin/cms/document-create-form/config.ts` - a list's create form shows only the required fields, and
  leaves the empty ones out of the body.
- `src/lib/model/describe-model.ts` - reads the model's default and keeps only `hasDefault`.
- `src/lib/field/is-required-by-model.ts` - a column is required when it is not nullable and has no default.
  `docs/models.md`, "Required columns", tells hosts so.
- `src/workflows/cms/steps/prepare-cms-document-input.ts` - fills the empty slugs before the check, for a create,
  an edit and the `validate` route. It is the one place where the server adds values to a body.
- `src/workflows/cms/steps/validate-cms-document.ts` - `listSavedNames` takes every name the body did not have
  for a filled slug, and checks it.
- `@medusajs/utils` `dist/dml/helpers/entity-builder/define-property.js:97-101` - a new row gets the model's default
  only when the property is `undefined`. An explicit `null` stays.
- [Payload](https://payloadcms.com/docs/fields/overview) - `defaultValue` on a field, a value or a function. It
  fills missing values in the Admin Panel and in API requests.
- [Sanity](https://www.sanity.io/docs/studio/initial-value-templates) - `initialValue`, described for new documents
  of the Studio.

## Target Behavior

| A new document | What is stored |
|---|---|
| A field the body has | the sent value, `null` included |
| A field the body leaves out, with `defaultValue` | the `defaultValue` |
| A field the body leaves out, without one | `null`, or `false` for a switch |
| A slug left empty | built from its source, as today, also when the source is a `defaultValue` |
| A column the config does not list | the model's default, as today |

- An edit never applies a default. A field it leaves out stays as stored.
- A new block follows the same table, in a new document and in a stored one.
- A form of a new document, and a new block, start with the `defaultValue` of each field.
- An editor may empty such a field before the first save. The form then sends `null`.
- An empty value is refused with `Required` where the column is not nullable.

## Proposed Solution

### Decisions

- **V1. The config is the only source of a default (user, 2026-12-16).** A model's `.default()` belongs to the
  model. It neither fills nor shows a field of the CMS.
  - Rejected: the default read from the model. A text or a hint would need a migration to change.
  - Rejected: the config's value with the model's behind it. Two sources may differ, and the editor would see
    neither rule.
  - Rejected: the form takes the defaults from the answer of the first save. Until then it would show an empty
    field where a value is about to be stored.
- **V2. The server applies it, and the form mirrors it (user, 2026-12-16).** A create through the API or the
  workflow stores what the Admin would. A first save of one section stores the defaults of the others.
- **V3. The key is `defaultValue`, on the field (user, 2026-12-16).** It is Payload's name and place. It is a data key,
  beside `type` and `options`, as it changes what is stored.
- **V4. A static value (user, 2026-12-16).** Payload also takes a function. A function of the CMS's config runs once,
  when the CMS is first used (D40), which would give every document the date of that moment. A function that runs for
  each document can be added later under a key of its own, such as `serverDefaultValue`, as the other functions of a
  field are named.
- **V5. The types that take it (user, 2026-12-16):** `text`, `textarea`, `number`, `boolean`, `date`, `select`, `combobox`,
  `text_list` and `url`. A slug has its source. A file and a related document are ids of one database, so a
  config could not name them for every environment. Rich text may follow.
- **V6. A listed column that is not nullable needs a value from the config (user, 2026-12-16).** Its field has a
  `defaultValue`, or a `serverValidation` that refuses `null`. A model's default no longer counts. A switch needs
  neither, as its empty value is `false`.
  - It is an error of the config like any other: `validateConfig` throws it, and the first CMS request answers it.
    Once `sub-config-start-check` is built, it stops Medusa's start with the rest.
- **V7. A save stays limited to its scopes (D42, user, 2026-12-16).** A first save does not check the defaults and empty
  values the server adds outside the touched scopes.

### Where the values are added

`prepareCmsDocumentInputStep` fills the left-out fields of a new document, and those of each new block, before it
builds the slugs. The `validate` route then checks a new document with the same values, and a rule over several
fields reads them.

The step also answers `filled_slugs`, the names of the slugs it filled. `validateCmsDocumentStep` takes them in
place of "every name the body did not have", which would check every section at the first save (V7).

`listCmsTakenValuesStep` runs before the fill, so for a new document it adds the defaults itself. Otherwise it
would not look up the slug of a title that comes from its `defaultValue`, and the second document would fail at
the unique index instead of getting `-2`.

A block is new by the test `prepareBlockRow` uses: the document stores no block with its id and type.
A block of a type its area does not allow is not filled, as it may be sent as its id and type only.

### The check of an empty value

The registry's field carries `nullable`, read from its column. `findFieldMessage` refuses an empty value the body
has when the column is not nullable, also in an optional validation scope left empty, as the database would refuse it.
`verifyDocumentBody` runs before the fill, so a field the body leaves out passes when it has a `defaultValue`.
So does a switch, which the fill turns off.

The Admin's create form shows every required field and sends each field it shows, an empty one as `null`. So it
needs no exception, and checks its values without `beforeFill`. That option also lets an empty slug pass, and
the form still asks for a required one.

`isRequiredByModel` takes the field's config for a listed column, and the model's default for one the config does
not list.

### Alternatives Considered

- **The form opened anew after a singleton's first save:** it loses the open tab and what the editor typed
  meanwhile, which E17 of `sub-section-edit-mode` keeps.
- **`null` sent by the first save and nothing else changed:** a `NOT NULL` column would refuse the first save, and
  no default would ever apply.

## Data Model and Persistence

No migration. Stored documents do not change. A host may keep `.default()` in its models. It still fills the
existing rows when a migration adds a column, and a row written outside the CMS.

## Contracts

```ts
fields: {
  days: { type: "number", label: "Days", defaultValue: 3 },
  visible: { type: "boolean", label: "Visible", defaultValue: true },
  layout: {
    type: "select",
    label: "Layout",
    options: [{ value: "wide", label: "Wide" }, { value: "narrow", label: "Narrow" }],
    defaultValue: "wide",
  },
}
```

| Type | `defaultValue` |
|---|---|
| `text`, `textarea`, `url`, `select`, `combobox` | `string` |
| `number` | `number` |
| `boolean` | `boolean` |
| `date` | `string`, an ISO date and time with an offset |
| `text_list`, `combobox` with `multiple` | `string[]` |
| `slug`, `media`, `relationship`, `richtext` | no such key |

The type of `defaultValue` follows the field's `type`, so TypeScript reports a wrong value where the config is
written. Two types of the config are split for it, and a host writes its config as before:

- `PlainField`, which `number`, `boolean`, `date` and `text_list` share, becomes one type for each of them.
  Otherwise a number would take `true`.
- `ComboboxField` becomes one type with `multiple: true`, whose default is a list, and one without, whose default is
  one value. They differ in nothing else.

The plugin refuses a config when:

- the field's type takes no `defaultValue`
- the value does not fit its field: a wrong type, an option the config does not list, more values than `max`, or a
  link outside the `linkPolicy`
- the value is empty: `""`, `[]` or `null`
- the field's `serverValidation` refuses the value. `serverPublishValidation` is not asked, as a draft may start
  incomplete
- the column is unique, as the second document could not be created
- a listed column that is not nullable has neither key (V6). The message names both ways out

A combobox whose options come from a hook takes any text, as a save does.

The Admin gets `defaultValue` and `nullable` with the other keys of a field. The Store API does not change. The
input of a host's `validate` hook stays the body as sent, as it is for a filled slug.

## UI/UX

- The fields show the value as if the editor had typed it. No new text.
- A card of a singleton without a document shows the defaults, as its form does. A required field with a default
  does not make the card "Incomplete".
- A list's create form shows the required fields, as today, each with its default. The others are filled by the
  server.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A singleton's first save of one section | the other sections store their defaults, and their required fields block nothing | unit test of both steps, HTTP test |
| A second save from the same open page | sends the values the first one stored | unit test of `useChangedScopes`' helpers, Admin browser test |
| A default the editor emptied before the first save, nullable column | `null` is stored | unit test of the step, HTTP test |
| The same with a column that is not nullable | `Required` at the field, in the form and from the server | unit test of the schema, HTTP test |
| The same in an optional validation scope left empty | `Required`, not an error of the database | unit test of the schema |
| A create through the API without the field | the default is stored | HTTP test |
| A create of a list without a required field that has a default | passes | HTTP test |
| A nullable column with a default in the model alone | `null` is stored | unit test of the step |
| A switch with `.default(true)` in the model alone | stored and shown as off | unit test of the step |
| An edit that leaves the field out, or a stored `null` | stays as stored, and the form shows it empty | unit tests of the step and of `buildFieldDefaults` |
| A new block in a stored document, beside a stored block | the new one gets its defaults, the stored one does not | unit test of the step |
| A title with a default, and a slug built from it | the slug is built, with `-2` for the second document | unit test of the step |
| A rule over two sections, one of them not sent | reads the default | unit test of the step |
| A changed `defaultValue` in the config | new documents get it, stored ones stay | none, follows from the create alone |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host relies on a nullable column's `.default()`, and new documents store `null` | medium | a host's content | the changeset and the docs say it, with the line to add | a host that does not read them finds empty fields |
| A host's config with a `NOT NULL` column and a model's default is refused after the update | medium | a host's CMS | the message names the field and the key, and `validateConfig` finds it in a test | the CMS routes answer an error until the config changes |
| The first save checks a section the editor did not touch | high | singletons | `filled_slugs` and a unit test with a required field in another section | none known |

**Rollout:** one release with `sub-section-edit-mode`, on its branch. The first host adds `defaultValue` where its
models have a default on a listed column.

**Rollback:** the key is removed from the config and the package goes back a version. Stored values stay valid.

## Dependencies

- `sub-section-edit-mode`: the validation scopes of a save (D42). An optional scope whose fields
  have only their defaults counts as empty (E15). That rule belongs to that sub-spec and uses `defaultValue`.
- `sub-config-start-check` is not needed. It moves every check of the config to the start, V6 among them.

## Acceptance Criteria

- [x] After a singleton's first save, the open form has the stored value of every field.
- [x] The next save of any section changes nothing the editor did not change.
- [x] The Admin, the API and the workflow store the same values for a field that is left out.
- [x] No save reaches the database with `null` for a listed column that is not nullable.
- [x] A first save of one section is not refused for another one.
- [x] The plugin refuses each wrong `defaultValue` listed in "Contracts", and the message says what to change.

## Phasing

### Phase 1 - The server

**Goal:** a create stores the config's defaults, whatever sent it.

**Prerequisites:** none

**Exit gate:** `yarn lint`, `yarn typecheck`, `yarn test:unit` and the HTTP specs of the documents and the singletons
pass.

### Phase 2 - The forms

**Goal:** a form shows what a create stores, and stays right after the first save.

**Prerequisites:** Phase 1

**Exit gate:** the gate, `yarn typecheck:admin` and the whole `yarn test:admin` pass.

### Phase 3 - The release

**Goal:** a host knows how to move its defaults to the config.

**Prerequisites:** Phase 2

**Exit gate:** a review of the changeset with `codee-medusa-plugin-delivery`.

The docs are no step of this spec. They are reviewed against the whole branch once its code is ready for its pull
request, and go out in a pull request of their own, as SDLC.md says (user, 2026-12-16).

## Implementation Plan

### Phase 1

1. **P1.1 - The key and its checks**
   - **Outcome:** the config takes `defaultValue`, and a wrong one is refused.
   - **Areas:** `src/lib/config/types/field.ts`, `src/lib/field/`, `src/lib/document/build-document-schema.ts`
   - **Changes:** the key on each type of V5, with `PlainField` and `ComboboxField` split as "Contracts" says.
     `defaultValue` and `nullable` on the registry's field. A new
     `validate-default-value.ts`. `buildValueSchema` and its helpers move from `build-document-schema.ts` to files of
     their own in `src/lib/field/`, as this check uses them too. `isRequiredByModel` and its three callers by V6.
     `isFilled` moves to `src/lib/field/` too, as the check of an empty default needs it.
     `defaultValue: "easy"` for the recipe's difficulty in the test config, and one for the title of the settings.
   - **Verification:** unit tests of each refused config, and of a type that takes no default. `yarn typecheck` over
     a test with `@ts-expect-error` on a wrong value of each split type and on a slug with the key.
   - **Verified:** 2026-12-16, the gate passes.

2. **P1.2 - The fill**
   - **Outcome:** a left-out field of a new document or a new block gets its value.
   - **Areas:** `src/workflows/cms/steps/prepare-cms-document-input.ts`, `validate-cms-document.ts`,
     `list-cms-taken-values.ts`, their three workflows, `src/lib/document/`, `src/lib/field/`
   - **Changes:** a new `src/lib/document/add-default-values.ts` for the fields and, through `mapDocumentBlocks`, the
     new blocks. The step calls it before the slugs. `filled_slugs` goes to the check.
   - **Verification:** unit tests of the three steps by the table of edge cases.
   - **Verified:** 2026-12-16, the gate passes.

3. **P1.3 - The check of an empty value**
   - **Outcome:** `Required` in place of the database's error, and no false `Required` before the fill.
   - **Areas:** `src/lib/document/build-document-schema.ts`, `src/api/middlewares/verify-document-body.ts`
   - **Verification:** unit tests of the schema. Cases in `admin-cms-documents.spec.ts` and
     `singleton-documents.spec.ts`, which the user runs.
   - **Verified:** 2026-12-16, the gate passes. The user ran `admin-cms-documents`, `singleton-documents`,
     `documents-without-drafts` and `relationships`, and they passed but for one case. Its expected snapshot
     missed the `null` of a new block's field. It is corrected, and `admin-cms-documents` passes.

### Phase 2

1. **P2.1 - The starting values**
   - **Outcome:** a new document's form, a new block and the cards show the defaults.
   - **Areas:** `src/admin/cms/common/utils/build-field-defaults.ts`, `document-edit-form/config.ts`,
     `document-drawer-form/`, `document-create-form/config.ts`, `route-page/`
   - **Changes:** `buildFieldDefaults` gives the `defaultValue` when it gets no stored values at all. Both edit forms
     tell it when there is no document, in place of an empty object. A stored `null` stays empty.
   - **Verification:** unit tests of the helpers, for a new document, a stored one and a new block.
   - **Verified:** 2026-12-16, the gate and the whole `yarn test:admin` pass.

2. **P2.2 - The body of a create**
   - **Outcome:** a default the editor emptied is stored empty.
   - **Areas:** `document-edit-form/config.ts`, `document-edit-form/hooks/use-document-save.ts`,
     `document-drawer-form/`, `document-create-form/config.ts`
   - **Changes:** the three forms send an empty field they show as `null`. `buildCreatePayload` goes, with its test.
   - **Verification:** unit tests of the create form's schema, and the scenarios of P2.3.
   - **Verified:** 2026-12-16, the gate and the whole `yarn test:admin` pass.

3. **P2.3 - The browser scenarios**
   - **Outcome:** the bug is covered as an editor meets it.
   - **Areas:** in `integration-tests/admin/`, `scenarios/singletons/edit-by-section.spec.ts` and
     `scenarios/lists/default-values.spec.ts`, `integration-tests/modules/test-content/cms-config.ts`,
     `integration-tests/http/cms/documents-without-drafts.spec.ts`
   - **Changes:** the title of the settings has a default since P1.1. The first save of the note stores it, and the
     drawer and the card show it. The label of the settings' links is required and has a default. The create form of
     a link starts with it, and an HTTP case creates a link without it. No new column, so no migration.
   - **Verification:** `yarn test:admin` and the HTTP spec with the new case.
   - **Verified:** 2026-12-16, the whole `yarn test:admin` (36 scenarios) and `documents-without-drafts` pass.

### Phase 3

1. **P3.1 - The changeset**
   - **Outcome:** a host reads what to change before it updates.
   - **Areas:** `.changeset/`
   - **Changes:** the key, the end of the model's default in the CMS, and the config that is refused now.
   - **Verification:** a review with `codee-medusa-plugin-delivery`.
   - **Verified:** 2026-12-17, in the one changeset of the branch, with P5.1 of `sub-section-edit-mode`.

## Short Tracker

- `done` - Phases 1 to 3

## Short Changelog

- 2026-12-16 - Written from finding B1 of the review of `feat/singleton-areas`: the config, not the model, gives a field's default (V1), and the server applies it (V2).
- 2026-12-17 - Done: released in 0.4.0.
