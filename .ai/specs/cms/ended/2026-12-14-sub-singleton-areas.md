# Areas in singletons

**Date:** 2026-12-14
**Status:** done
**Task:** MOS-57
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md), D4, D26, D27, D37, [sub-singletons](./2026-11-18-sub-singletons.md)

## TLDR

A singleton cannot have areas today, so a one-of-a-kind page with repeating sections, such as an FAQ or a
legal page, cannot be a singleton. A store moving from Sanity hit this in six of its eleven singletons
(feedback, 2026-12-13). This sub-spec lets a singleton take `admin.edit`, as a list does: `"drawer"`, today's cards and drawers,
stays the default, and `"page"` edits the singleton on a document page with one **Save**. A section with
areas is edited on a page in either mode. Drafts stay out.

## Problem

`validateSingleton` refuses a singleton with areas: `a singleton cannot have areas`. Two
decisions stand behind the rule (sub-singletons, "Target Behavior", user, 2026-11-18):

- Areas are for content (D4), and a singleton was meant for settings, such as a footer or contact data.
- A singleton's page draws a card per section, each edited in a drawer and saved on its own, after
  Medusa's settings pages. A drawer saves fields only and has no blocks.

The feedback shows that the first decision was too narrow. A store keeps legal pages, a product-page
accordion and an FAQ as singletons, and each of them holds a repeating list of sections. The workaround
is a list collection with one document, guarded by `validate` hooks against a second create and a
delete, with `admin.actions: []` to hide **Create**. It leaves the editor a table of one row, and
nothing creates the first document once **Create** is hidden.

## Current State and Evidence

- `packages/cms/src/lib/collection/validate-singleton.ts` - refuses areas and `drafts: true` on a
  singleton, and a section without a `label`.
- `packages/cms/src/lib/collection/validate-edit-mode.ts` - refuses `admin.edit` and `admin.table` on a
  singleton, and areas on a collection with `edit: "drawer"`.
- `packages/cms/src/lib/collection/prepare-collection-actions.ts` - refuses `admin.actions` on a
  singleton, as its page has no header.
- `packages/cms/src/admin/cms/route-page/` - a route's page draws a singleton's sections as cards
  (`singleton-section-card.tsx`), each opening the drawer at
  `src/admin/routes/cms/[slug]/@sections/[singleton]/[section]/edit/page.tsx`.
- `packages/cms/src/admin/cms/document-drawer-form/document-drawer-form.tsx` - the drawer edits and saves
  the fields of its sections alone. The first save of a singleton creates its document.
- `packages/cms/src/admin/cms/document-edit-form/document-edit-form.tsx` - the only form that draws
  areas, through `common/area-blocks/`. It serves the document page at
  `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx`, which finds only a collection that is not a
  singleton.
- `packages/cms/src/admin/cms/document-edit-form/config.ts` - `buildUpdatePayload` leaves out the areas
  the editor did not change, and a save writes everything it is sent (D27). So a save may carry one area
  alone.
- `packages/cms/src/admin/cms/common/hooks/use-singleton-documents.ts` - the singleton's page reads its
  document through the single read, which returns its areas.
- `.ai/specs/references/local/payload-4-beta-7-analysis.md`, "1.2 Globals" - a Payload global is a
  collection of one document, with the same fields, blocks included, and versions with drafts.
- Strapi's single types are edited in the same form as its collection types, dynamic zones included.
  **Assumption:** from general knowledge of Strapi, not from an analysis in `references/local/`.
- `packages/cms/src/workflows/cms/workflows/create-cms-document.ts` - a create writes the document, its
  area rows and its blocks. So the first save of a singleton may carry its areas. In a collection
  without drafts, the create is checked as a publish, so it needs every required field.
- `packages/cms/src/admin/cms/document-edit-form/document-edit-form.tsx` - the form takes an existing
  `document`. It reads it for the update, the reload, the header, the version view and the widgets'
  data.
- `packages/cms/src/admin/cms/document-action-menu/document-action-menu.tsx` - the menu always holds
  **Delete**, and **Discard** only with unpublished changes.
- `packages/cms/src/admin/cms/document-drawer-form/document-drawer-form.tsx` - the first save of a
  singleton sends a create of the fields that are not `null`. When the create is refused, the drawer
  reads the page again.
- `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx` exports no `handle.breadcrumb`, so a
  document's page adds no breadcrumb of its own.
- `src/admin/routes/cms/[slug]/@sections/[singleton]/[section]/edit/page.tsx` opens the drawer for any
  singleton the route shows.
- `src/admin-extensions/index.ts` exports no part of a document's address.
- `@medusajs/dashboard`, `LayoutComposer` - `disableWidgets` draws the sections without the widgets of
  the zones. The dashboard's query client does not refetch when the window gets focus.
- **Inference:** the backend stores, reads and saves areas the same way for every collection, so the
  change sits in the config checks and the Admin.

## Target Behavior

- A singleton takes `admin.edit`. Left out, it is `"drawer"`, and the singleton works as today.
- A singleton may have areas in either mode. A section with areas always opens on a page (S2).
- A singleton with `edit: "page"` opens on the document page at `/app/cms/<route>/<collection>/singleton`:
  the word `singleton` stands in place of the id, which the singleton may not have yet. The page shows
  every section that names no `edit` of its own, in its column, with its fields and areas, and one
  **Save**.
- Before the first save, the page shows the default of each field and each area without blocks. The first
  **Save** creates the document with the validation scopes the editor changed. Every later **Save**
  updates it.
- When a required field of a changed scope is empty, the server refuses the save, the first one included.
  Each error shows at its field, and what the editor typed stays.
- When another editor saved first, the server refuses the create. The page shows the server's message
  with **Reload**, and what the editor typed stays until they click it. **Reload** opens the page with
  the stored document.
- Every save is live at once. The header says so, as it does for a list without drafts.
- The page has no action menu, so it offers no **Delete**. The server refuses to delete a singleton's
  document, as it does today.
- A host's widget links to the page with `SINGLETON_ID`, exported from `@mostrajs/cms/admin-extensions`.
- A route's page shows a card per section in either mode, with the section's values and **Edit** (S7). The
  route's page keeps its other entries, its child routes and its widgets.
- The Store API reads a singleton with areas as it reads any document: the list route returns the
  document, and its areas when `fields` asks for them (D10).

## Proposed Solution

### Decisions

- **S1. A singleton takes `admin.edit` (user, 2026-12-14).** `"drawer"` draws a card per section, each
  edited in a drawer, as today, and is the default for a singleton, so no host's config changes.
  `"page"` edits the singleton on a document page, with one **Save** for every section that names no `edit`
  of its own. A list keeps `"page"` as its default.
  - Rejected: the mode chosen by the config, areas meaning a page. It hides the behavior, and a
    singleton without areas could not choose the page.
  - Rejected: a focus modal for a section that holds an area, the cards kept. It keeps one save per
    section, but the singletons that need areas hold content, which established CMSs edit in one form.
- **S2. A singleton takes areas in either mode, and a section with areas opens on a page (user, 2026-12-14,
  changed 2026-12-15).** A drawer has no blocks. With `admin.edit: "drawer"`, a section with areas gets a page of
  its own, with nothing set in the config. `a singleton cannot have areas` goes away. A list with
  `edit: "drawer"` still takes no areas. Detail: [sub-section-edit-mode](./2026-12-15-sub-section-edit-mode.md), E9.
  - Rejected: areas only in a singleton with `edit: "page"`. One area would move every section out of its
    drawer.
- **S3. No drafts here (user, 2026-12-14).** A singleton's save stays live at once, `edit: "page"`
  included. Drafts for a singleton are a later sub-spec.
- **S4. The first save of the page creates the document, as the drawer's does (user, 2026-12-14).** The
  page opens with the defaults of the fields before the singleton has a document, and its first **Save**
  sends a create with the validation scopes the editor changed. When another editor saved first,
  the server refuses the create, and the page shows the message with **Reload**, as it does for a save from an outdated form.
  - Rejected: reading the document again at once, so the next **Save** updates it. The editor's form
    would compare their empty areas with the stored ones and send them as changed, so the save would
    delete the other editor's blocks.
  - Rejected: creating an empty document when the page opens. A collection without drafts checks a
    create as a publish, so a singleton with a required field could not open. The store would read an
    empty published document where today it reads none. Opening the page would send
    `cms.document.created` and run the host's `validate` hook. An editor who may only read, once
    `sub-cms-permissions` ships, would write by opening the page.
  - Document locking, which the main spec leaves for later, would make the conflict rarer. A form
    whose editing another editor took over still needs this answer.
- **S5. A singleton's page is the document page, with `singleton` for its id (user, 2026-12-14).** The
  address `/app/cms/<route>/<collection>/singleton` reuses the route of a document, so one page and one
  shape of address serve every collection, and a singleton's address is known before its first save.
  - Rejected: `/app/cms/<route>/<collection>`, an address with no id. It needs a route of its own and a
    second shape of address for anything that links to a document.
  - Rejected: the singleton's real id in the address. It does not exist before the first save.
- **S6. What a singleton still refuses, in either mode (user, 2026-12-14).** `admin.table` and
  `admin.actions` stay refused, as a singleton has no table and its page has no collection header. Every
  section of a singleton still needs a `label`, with either mode, so a switch between the modes never
  breaks the config. The label titles the section, and with `"drawer"` its card and its drawer too.
  - Rejected: a `label` only with `"drawer"`, as in a list. The plugin would refuse a singleton with `"page"`
    and a section without a label once it is switched to `"drawer"`.
- **S7. A route's page shows a card per section, also for a singleton edited on its page (user, 2026-12-14,
  changed 2026-12-15).** Each card is in its section's column and shows the section's values. **Edit** of a section
  that shares the singleton's page opens `/app/cms/<route>/<collection>/singleton`. Detail:
  [sub-section-edit-mode](./2026-12-15-sub-section-edit-mode.md), E5 and E6.
  - Rejected: one card without values for the whole singleton. The same singleton would look different in each
    mode.
  - Rejected: the form itself at `/app/cms/<route>` when the route shows that singleton alone. It saves
    a click, but gives one form two addresses and makes the route's page draw a different thing by the
    number of its entries.
- **S8. `SINGLETON_ID` is exported to hosts (user, 2026-12-14).** `@mostrajs/cms/admin-extensions`
  exports the constant, so a host's widget builds the address of a singleton's page from it and from
  its own data, and never writes the word itself. If the word changes, the host's links follow it.
  - Rejected: the word `singleton` in the docs alone. A host would write it into its code, and a change
    of the word would break its links.
  - Rejected for now: a `buildDocumentPath` that builds the whole address. It would also hide the shape
    of the address, but the constant covers today's need, and the function can be added later without
    a breaking change.

### Architecture

The backend writes and reads areas the same way for every collection, so nothing changes there. The
change sits in the config checks and the Admin:

- **The config checks** in `src/lib/collection/`: `validateEditMode` checks `admin.edit` on a singleton
  too, and `validateSingleton` no longer refuses areas. `prepareCollection` fills `admin.edit` with
  `"drawer"` for a singleton, so the projection always carries the mode.
- **The document page** at `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx` serves both kinds
  of collection. For a list, `[id]` is the document's id, as today. For a singleton with sections that share
  its page, `[id]` is `singleton`, and the page renders `SingletonEditForm`. This component reads the document
  through `useSingletonDocument`, then renders `DocumentEditForm` with the document or `null`. It passes
  `latestVersion` as `null`, as a singleton has no versions (S3). The form's key has the singleton's slug, the
  keys of its sections and how many times the form asked to open anew. It leaves out the document's id, so the
  first save keeps the form open.
- **`DocumentEditForm`** takes `document: AdminDocument | null`. With `null`, it starts from the defaults of
  its fields. A hook, `useDocumentSave` in `document-edit-form/hooks/`, sends a create while the document
  does not exist and an update once it does. The body of a create has the validation scopes the editor changed,
  each whole. An empty field goes as `null`, so the server does not give it its default. `DocumentDrawerForm`
  sends the same body. The header draws no action menu for a singleton.
  `LayoutComposer` takes `disableWidgets` while the document does not exist. The history and the version
  view need drafts, so a singleton never shows them.

After its own create, the page reads the singleton again, and the form stays open. Its next save is an update, as
the answer gave the document's id. When the create is refused because the document exists, the page reads
nothing, and the form shows `StaleVersionAlert` with the server's message. Its **Reload** reads the
singleton again, and the form opens with the stored document. The dashboard's query client does not
refetch on focus, so the document under the form changes only after the editor's save or **Reload**.

The word `singleton` cannot meet a real id: Medusa generates a document's id from the model's prefix and
a ULID, such as `tset_01J...`. The word lives in one constant, `SINGLETON_ID`. The singleton's card
builds the address with it, and the document page reads the address with it. A host's widget builds
the address with it too (S8).

The drawer of a singleton's section, at `@sections/[singleton]/[section]/edit`, opens only for a section
edited in a drawer.

## Data Model and Persistence

The plugin's tables do not change. A host that gives a singleton areas adds what any collection with
areas needs (D4): a `hasMany` named `mostra_areas` on the singleton's model, cascading its deletes, and a
nullable `belongsTo` to the singleton on the area model, named in its owner check. The host generates
its migration.

## Contracts

Configuration, in `CollectionConfig.admin`:

| Key | List | Singleton |
|---|---|---|
| `edit` | `"page"` (default) or `"drawer"` | `"drawer"` (default) or `"page"` |
| `table` | allowed | refused |
| `actions` | allowed | refused |
| `sections[].label` | optional | required |
| `areas` | needs `"page"` | in either mode, its section opens on a page |

Config errors:

The plugin checks the config when the CMS is first used, not when Medusa starts. So Medusa starts with a config
the plugin refuses, and every CMS route then answers the error. Only the table names are checked at start, until
[sub-config-start-check](../2026-11-21-sub-config-start-check.md) is built.

- A singleton's section with areas that names `edit: "drawer"` is refused, with the message in "Contracts" of
  `sub-section-edit-mode`.
- A singleton with `admin.table`: `<path>: a singleton takes no admin "table", as it has no table`. This
  replaces `a singleton takes no admin "edit" or "table"`.
- An unknown `admin.edit` on a singleton gets the message a list gets: `admin "edit" needs "page" or
  "drawer"`.
- A singleton with `admin.actions`: `<path>: a singleton takes no admin "actions", as it has no table`.
  This replaces `as its page has no header`, as a singleton edited on its page has a header.
- A singleton's section without a label: `<path>: a singleton's admin section [<index>] needs a
  "label", which titles the section`. This replaces `which titles its card and its drawer`.
- `a singleton cannot have areas` goes away.

The projection: `ClientCollection.admin.edit` is set for a singleton too. Code that tells a singleton by
`admin.edit === undefined` does not exist today, so nothing reads the old value.

The Admin and Store API routes, the workflows, their hooks and the events do not change.
`DocumentWidgetData` keeps its type: the page draws a host's widgets in `cms.document.details` and
`.side` once the document exists, and none before the first save.

`@mostrajs/cms/admin-extensions` exports `SINGLETON_ID`, whose value is `"singleton"` (S8). A host's
widget builds the address of a singleton's page as `/cms/<route>/<collection>/${SINGLETON_ID}`, from
the route and the collection its data names. The export is additive. Changing the value of the
constant breaks no host, while changing the shape of the address does.

## UI/UX

- The singleton's page is the document page: the header with the singleton's title, the
  `useAsTitle` field or its singular label, the note that a save is live, and **Save**. The sections
  stand in their columns, and the details section on the side shows when and by whom the document was
  created and changed, once it exists.
- The header draws no action menu for a singleton. Without drafts, the menu would hold **Delete** alone,
  which a singleton refuses.
- The breadcrumbs are those of a list's document page, which adds none of its own. A breadcrumb with
  the document's title, for every document page, is a change of its own.
- No new UI text: the page uses the texts of the document page, and a refused first save shows the
  server's message in `StaleVersionAlert`, with its **Reload**.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A singleton with areas and no `admin.edit` | its section with areas opens on a page of its own, and the others in drawers | registry unit test |
| A singleton with `edit: "drawer"` and areas | the same | registry unit test |
| A singleton with `edit: "page"` and `drafts: true` | the config is refused, as today | registry unit test |
| A singleton with `admin.table`, with either mode | the config is refused | registry unit test |
| A section without a label in a singleton with `edit: "page"` | the config is refused, as with `"drawer"` | registry unit test |
| A singleton without `admin.edit` and without areas | works as today: cards and drawers | registry unit test, existing HTTP tests |
| The first save of a singleton with areas | the document is created with its fields, area rows and blocks | HTTP test |
| A save that sends one area alone | that area is written, the fields and the other areas stay | HTTP test |
| The first save with a required field empty | 400 with the field's error, and no document is created | HTTP test |
| A save with a required field empty, once the document exists | 400, the error shows at its field, and what the editor typed stays | Admin walkthrough |
| A second editor saves the page for the first time after the first editor's save | the create answers 400, the page shows the message with **Reload**, and what the editor typed stays until they click it | HTTP test for the 400, Admin walkthrough for the page |
| Two first saves at the same moment | both may pass, as the create reads the count before it writes and the host's table has no constraint, as with `sub-singletons` | none, a known limit |
| The drawer of a section, opened by its address, for a section edited on a page | the error boundary | Admin walkthrough |
| A delete of the singleton's document through the API | 400, as today | existing HTTP test |
| The store lists a singleton with `fields` that read its areas | the document with its areas | HTTP test |
| `/app/cms/<route>/<collection>/singleton` for a list, a singleton without a section that shares its page, or a collection the route does not show | the dashboard's error boundary, naming the collection | Admin walkthrough |
| `/app/cms/<route>/<collection>/<id>` for a singleton, with its real id | the error boundary, as a singleton opens only through `singleton` | Admin walkthrough |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host's code or widget tells a singleton by `admin.edit` being empty | low | Admin | The projection's `admin.edit` is internal, and the plugin's own code uses `singleton` | A host reading the projection's internals |
| An editor builds a long page and a save fails | medium | content | The form keeps what the editor typed and shows the server's errors, as the document page does | none beyond today's document page |
| Every save of a content page goes live at once | medium | content | The header's note says so, and drafts for a singleton come in a later sub-spec | Until that sub-spec ships |
| The default of `admin.edit` differs between a list and a singleton | low | DX | The JSDoc of `edit` and `docs/collections.md` state both defaults | A developer who reads neither |
| A host's link to a singleton's page breaks when the address changes its shape | low | host's Admin | `SINGLETON_ID` covers the word, and `docs/admin.md` states the shape | A change of the shape needs a major version |

**Rollout:** additive. A host's config without `edit` on a singleton keeps working. A host turns the
page on with `edit: "page"`, adds the area relations to its models and generates the migration.

**Rollback:** a host removes `edit: "page"` and its singleton's areas, or stays on the earlier version.
An earlier version refuses a singleton with areas, so the host removes them first. The rows
of its areas stay in its tables until the host drops them.

## Dependencies

- `sub-block-areas` is active, and a singleton's areas take its blocks with areas as any collection does.
  Nothing here waits for it.
- The write path of a document with areas: `createCmsDocumentWorkflow`, `updateCmsDocumentWorkflow`.
- The test module of the CMS gains a singleton with areas, and the user generates its migration with
  `yarn test:db:generate`.

## Acceptance Criteria

- [ ] The config takes a singleton with areas in either mode, and its section with areas opens on a page.
- [ ] A singleton without `admin.edit` works as before, its cards and drawers unchanged.
- [ ] The singleton's page creates the document with its blocks on the first save, and updates it after.
- [ ] A first save refused because the document exists shows **Reload**, and keeps what the editor
  typed until they click it.
- [ ] The page has no **Delete**, and a delete through the API is refused.
- [ ] The Store API returns the singleton's areas when `fields` asks for them.
- [ ] `@mostrajs/cms/admin-extensions` exports `SINGLETON_ID`.

## Phasing

### Phase 1 - A singleton edited on a page, with areas

**Goal:** a host gives a singleton areas, and an editor fills them on the singleton's page.

**Prerequisites:** None.

**Exit gate:** `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn test:unit` pass. The HTTP
tests of 1a pass. The walkthrough of 1b passes in the first host.

- **1a The config and the backend proof.** The checks accept `edit` and areas on a singleton, and the
  test module proves the writes and the store read.
- **1b The singleton's page.** The page, the form from `null` and its refused first save, no action
  menu, the singleton's card on the route's page, and the export of `SINGLETON_ID`.
- **1c Release.** A changeset.

## Implementation Plan

The steps say what each of them built. `sub-section-edit-mode` and `sub-default-values` changed some of it later: S2,
S7, the form's key and the body of a create. The sections above describe the result.

### Phase 1

#### 1a The config and the backend proof

1. **P1.1 - The checks take `edit` on a singleton**
   - **Outcome:** a singleton takes `edit: "drawer"` or `"page"`, `"drawer"` by default, and areas only
     with `"page"`. The errors of "Contracts" replace the old ones.
   - **Areas:** `src/lib/collection/validate-edit-mode.ts`, `validate-singleton.ts`,
     `prepare-collection.ts`, `src/lib/collection/types/collection.ts`,
     `src/lib/config/types/collection.ts` (the JSDoc of `edit`, `table`, `actions` and `sections`).
   - **Changes:** `validateEditMode` refuses `admin.table` on a singleton, checks `admin.edit` against
     `EDIT_MODES` for every collection, and applies the drawer's rules to a singleton's default too, with
     the singleton's message for areas. `validateSingleton` drops its areas check and keeps its label
     check, its message saying the label titles the section. `validateEditMode` returns the mode, its
     default filled in, and `prepareCollection` puts it in the projection. The singleton's `actions`
     message names its table, not its page's header.
   - **Verification:** `src/lib/registry/__tests__/prepare-registry.unit.spec.ts`, one case per row of
     the registry in "Edge Cases". `yarn test:unit`, `yarn typecheck`.
   - **Verified:** 2026-12-14, `yarn test:unit` (1444 passed), `yarn typecheck`, `yarn typecheck:admin`,
     `yarn lint`, `yarn format:check`.

2. **P1.2 - A singleton with areas in the test module**
   - **Outcome:** the test app has a singleton `faq`, edited on a page, with an area `questions` that
     takes `tip` blocks.
   - **Areas:** `integration-tests/modules/test-content/models/test-faq.ts` (new), `test-section.ts`,
     `models/index.ts`, `service.ts`, `cms-config.ts`, and the unit tests that read the whole test
     config: the routes, the collections' step, the area model's check.
   - **Changes:** `TestFaq` with a `title` that is not nullable, so the field is required, the CMS
     columns of a collection without drafts, and a cascading `hasMany` named `mostra_areas`. Its config
     takes `singleton: true`, `admin.edit: "page"` and `areas.questions`. `TestSection` gains a nullable
     `belongsTo` to `TestFaq`. Its check `CHK_owner` becomes `num_nonnulls(recipe_id, faq_id) = 1`. A
     unique index on `faq_id` and `mostra_name` takes the condition of the recipe's index:
     `faq_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL`. The plugin checks that a
     check names `faq_id`, but not its expression nor the index, so a mistake there shows only in the
     tests. The user runs `yarn test:db:generate`.
   - **Verification:** the test app starts with the config, through the HTTP tests of P1.3.
   - **Verified:** 2026-12-14, the user's `yarn test:db:generate` (`Migration20261214202654`), and the
     test app started for the HTTP tests of P1.3.

3. **P1.3 - HTTP tests of a singleton with areas**
   - **Outcome:** the writes and the store read of a singleton with areas are proven over HTTP.
   - **Areas:** `integration-tests/http/cms/singleton-documents.spec.ts`.
   - **Changes:** cases for the first create with blocks, a first create without `title` refused with
     no document left, an update that sends one area alone, a second create refused, and a store list
     whose `fields` read the areas.
   - **Verification:** the user runs that file alone, `yarn test:integration:http` with its path.
   - **Verified:** 2026-12-14, the user ran `singleton-documents.spec.ts`, and it passed.

#### 1b The singleton's page

4. **P1.4 - `SINGLETON_ID` for the plugin and the hosts**
   - **Outcome:** the word of a singleton's address lives in one constant, which hosts import (S8).
   - **Areas:** `src/admin-extensions/constants/singleton-id.ts` (new), `src/admin-extensions/index.ts`.
   - **Changes:** `SINGLETON_ID = "singleton"`, with its JSDoc naming the address it builds. The entry
     exports it beside its other exports.
   - **Verification:** `yarn typecheck:admin`. A constant carries no logic to test.
   - **Verified:** 2026-12-14, `yarn typecheck:admin`.

5. **P1.5 - The body of a first save, and the message of an existing singleton**
   - **Outcome:** the drawer and the page send the same create body, and the Admin tells a refused
     first save by one constant the server writes.
   - **Areas:** `src/admin/cms/document-edit-form/config.ts`,
     `src/admin/cms/document-drawer-form/document-drawer-form.tsx`,
     `src/lib/collection/constants/singleton.ts` (new), `src/workflows/cms/steps/validate-cms-singleton.ts`.
   - **Changes:** `buildCreatePayload(values)` leaves out the fields that are `null`, so their columns
     keep their defaults, and keeps every area. The drawer takes its create body from it.
     `SINGLETON_EXISTS_MESSAGE` holds the step's message for a create while the document exists.
   - **Verification:** `src/admin/cms/document-edit-form/__tests__/build-create-payload.unit.spec.ts`.
     `validate-cms-singleton.unit.spec.ts` keeps passing. `yarn test:unit`.
   - **Verified:** 2026-12-14, `yarn test:unit` (1446 passed), `yarn typecheck`, `yarn lint`.

6. **P1.6 - `DocumentEditForm` from `null`**
   - **Outcome:** the form edits a document that does not exist yet, and its first save creates it.
   - **Areas:** `src/admin/cms/document-edit-form/document-edit-form.tsx`, `document-edit-header.tsx`,
     `hooks/use-document-save.ts` (new), `src/admin/hooks/api/documents/documents.ts`.
   - **Changes:** `document: AdminDocument | null`. `useDocumentSave` sends a create with
     `buildCreatePayload` while the document is `null`, and an update with `buildUpdatePayload` once
     it exists. A create refused with `SINGLETON_EXISTS_MESSAGE` shows `StaleVersionAlert`.
     `useRefreshDocument` takes no id for a document that does not exist, and then reads the document
     lists again, where a singleton finds its document. The header draws no action menu for a singleton,
     and reads no status from a `null` document. `LayoutComposer` takes `disableWidgets` while the
     document is `null`. The status, history and version view stay behind drafts, which a singleton has
     none of.
   - **Verification:** `yarn typecheck:admin`, `yarn test:unit`, and the walkthrough of P1.9.
   - **Verified:** 2026-12-15, the user's walkthrough in the first host.

7. **P1.7 - The document page serves a singleton edited on its page**
   - **Outcome:** `/cms/<route>/<collection>/singleton` opens the singleton's form, with its document
     or before its first save.
   - **Areas:** `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx`.
   - **Changes:** with `[id]` equal to `SINGLETON_ID`, the page finds a singleton with `edit: "page"`
     that the route shows, reads it through `useSingletonDocuments`, and renders `DocumentEditForm` keyed
     by the document's id, or by `SINGLETON_ID` before the first save, with `latestVersion` `null`. The
     details section shows once the document exists. Any other `[id]` finds a list, as today. Both reads
     run on every render, each turned off for the other case.
   - **Verification:** `yarn typecheck:admin`, and the walkthrough of P1.9.
   - **Verified:** 2026-12-15, the user's walkthrough in the first host.

8. **P1.8 - The route's page and the section's drawer**
   - **Outcome:** a route's page shows a singleton edited on its page as one card, and the drawer of a
     section opens only for a singleton edited in drawers.
   - **Areas:** `src/admin/cms/route-page/singleton-page-card.tsx` (new), `route-page.tsx`,
     `src/admin/routes/cms/[slug]/@sections/[singleton]/[section]/edit/page.tsx`.
   - **Changes:** `SingletonPageCard` shows the singleton's singular label, its description when it has
     one, and **Edit**, which opens its page. The route's page draws it in the main column, in the
     route's order, in place of the section cards. The drawer's page finds only a singleton with
     `edit: "drawer"`, and the error boundary takes any other.
   - **Verification:** `yarn typecheck:admin`, and the walkthrough of P1.9.
   - **Verified:** 2026-12-15, the user's walkthrough in the first host.

9. **P1.9 - The walkthrough in the first host**
   - **Outcome:** an editor fills a singleton's areas on its page in the first host.
   - **Areas:** the first host's backend: its product page settings get a `faq` area of
     `accordion_item` blocks, with the block's model, the relation on the area model, and the config. Its
     site settings stay in the drawer. The host's own rules govern that change. The user generates and
     runs its migration.
   - **Changes:** the plugin reaches the host through `npx tsc -p tsconfig.json --emitDeclarationOnly`
     and `yalc publish --push --no-scripts`, while the user's `yarn dev` runs.
   - **Verification:** the user opens the singleton from its route's card, saves it for the first time
     with blocks, saves it again, and opens a section's drawer address to see the error boundary.
   - **Verified:** 2026-12-15, the user confirmed P1.6 to P1.8 in the first host.

10. **P1.10 - What the walkthrough found in a document without drafts (user, 2026-12-15)**
   - **Outcome:** in a collection without drafts, the Admin marks and checks a block's field that a
     publish needs as required at every save. Every save of a document moves its `updated_at`.
   - **Areas:** `src/lib/field/prepare-live-fields.ts`, `src/lib/collection/prepare-collection.ts`,
     `src/workflows/cms/steps/list-cms-collections.ts`, `src/workflows/cms/steps/prepare-cms-write.ts`.
   - **Changes:** `prepareLiveFields` holds what `prepareCollection` did for a collection's own fields,
     and the Admin's description of a block type uses it too. The label said "(Required to publish)"
     where nothing is published, and only the server refused the empty field. An edit's write sets
     `updated_at`, as Medusa moves it only when another column of the row changes, which a save of blocks
     alone by the same editor does not do.
   - **Verification:** the unit tests of the helper and of both steps, and an HTTP case in
     `singleton-documents.spec.ts` that saves the FAQ's questions alone.
   - **Verified:** 2026-12-15, the user ran `singleton-documents.spec.ts`, and it passed.

#### 1c Release

Moved to [sub-section-edit-mode](./2026-12-15-sub-section-edit-mode.md), Phase 5 (user, 2026-12-15): both
sub-specs go out in one pull request, so the changeset is written once. That sub-spec also
changes S2 and S7 here: the mode is set per section, and each section has its card.

## Short Tracker

- `done` - 1a: P1.1 to P1.3
- `done` - 1b: P1.4 to P1.10
- `done` - Phase 1 / 1c: the changeset, in Phase 5 of `sub-section-edit-mode`

## Short Changelog

- 2026-12-14 - Written from a store's feedback of 2026-12-13: `admin.edit` on a singleton (S1), areas with `"page"` (S2), no drafts (S3), the first save creates (S4), `singleton` in place of the id (S5), what a singleton still refuses (S6), a card on the route's page (S7).
- 2026-12-14 - Review: a refused first save shows **Reload** (S4), `SINGLETON_ID` is exported to hosts (S8), and the breadcrumbs stay those of a document page.
- 2026-12-15 - Scope: the walkthrough added P1.10, the required fields of blocks without drafts and `updated_at` at every save.
- 2026-12-15 - Scope: the docs and the changeset moved to `sub-section-edit-mode`, which sets the mode per section.
- 2026-12-17 - Review: areas in either mode (S2) and a card per section (S7), as `sub-section-edit-mode` decided, and a refused config answers its error at the first use of the CMS.
- 2026-12-17 - Done: released in 0.4.0.
