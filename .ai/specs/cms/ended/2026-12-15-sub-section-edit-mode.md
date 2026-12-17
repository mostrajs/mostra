# Edit mode per section, and validation scopes

**Date:** 2026-12-15
**Status:** done
**Task:** MOS-68
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md), D4, D19, D27, D36, D37, [sub-singleton-areas](./2026-12-14-sub-singleton-areas.md)

## TLDR

Today one `admin.edit` decides how a whole singleton is edited. Once a singleton gets one area, every
section moves from its drawer to the page. With this sub-spec, a section with areas always opens on a
page, and any other section opens in a drawer or on a page, as its `edit` says. The singleton stays one
document in one table.

Today a required field blocks every save of its document. With this sub-spec it blocks only a save that
changes its **validation scope**: the fields and areas that are checked together. Each section is a scope.
With `validationScope`, a host makes a tab, a collapsible or a group a scope of its own, or the whole
document one scope. A form sends the scopes the editor changed, and the server checks each of them whole.
So the store may read a document whose required fields are not all filled.

The server changes first, then the forms, then the cards. The config accepts `edit` on a section last,
once the Admin can draw it.

## Problem

- Product page settings have a text for shipping and returns, and an FAQ made of blocks. The text fits a
  drawer, as Medusa's own settings do. The FAQ needs a page, because a drawer has no blocks. With one
  mode per singleton, the text loses its drawer and its preview on the card.
- Splitting the content into two singletons gives each its own mode, but costs a second table, a
  migration and a second store read. The split would follow the form, not the content.
- A singleton's first save is checked as a whole document. With a required field in section B, an editor
  cannot save section A first. With required fields in two drawers, the Admin cannot create the document
  at all, because each drawer waits for the other.
- A form with tabs has one **Save**. A required field in a tab that can wait, such as delivery or SEO,
  blocks a save of the tab the editor works in.

## Current State and Evidence

Paths are written from `packages/cms/`.

**Server**

- `src/workflows/cms/steps/validate-cms-document.ts` - an edit is checked as the stored values with the
  sent ones over them, so a problem of an unsent field refuses the save. A create is checked from its
  body alone. An area the body leaves out is not checked, not even for its number of blocks.
- `src/workflows/cms/steps/prepare-cms-document-input.ts` - a create fills every empty slug, whatever
  section the slug is in. An edit fills only a slug the body sends empty. The check runs after it.
- `src/workflows/cms/workflows/validate-cms-document.ts` - the live validation checks the form's fields
  alone and reads no stored document. A rule over several fields therefore gets `null` for a field
  another drawer edits, and `blockSave` in `use-document-form-checks.ts` stops the save on its error.
- `src/api/middlewares/verify-document-body.ts` - on a create, checks every required field. On an edit,
  only the fields whose keys the body has.
- `src/lib/document/build-document-schema.ts` - a rule over several fields runs only once no field has a
  problem. `docs/validation.md`, "Rule timing", promises this to hosts.
- Checked with Zod 4.6.6, the installed version (2026-12-15): when a rule's object types a field as
  `z.string()` and the value is `null`, its `refine` does not run. A `refine` that reads the `null`
  value without a check throws. Zod has no named groups. Its `pick()` checks some of an object's keys, and
  throws on an object with a `refine`.
- `src/lib/collection/validate-edit-mode.ts` - resolves one mode per collection, and refuses a singleton
  with areas in `"drawer"`.
- `src/lib/layout/prepare-field-sections.ts` - every field and area of a collection is in exactly one
  section, and every section has a key of its own.
- `src/lib/field/validate-required-field.ts` - a field whose column is `NOT NULL` without a default must
  be required at every save.
- `src/workflows/cms/steps/list-cms-collections.ts` - since P1.10 of sub-singleton-areas, a field a
  publish needs reaches the Admin as required always in a collection without drafts.
- `src/lib/document/document-errors.ts` - a refused save answers one `<path>: <message>` line per
  problem, and the `validate` route a list of `{ path, message }`. The path names the field, and for a
  block its place, such as `sections.2.heading`. Neither names a section.

**Admin**

- `src/admin/components/manager-form-fields/layout/` - every tab stays mounted, so a form sends the
  fields of all its tabs. A tab, and a closed collapsible, show how many errors their fields have
  (`countLayoutErrors`).
- `src/admin/cms/common/utils/set-server-errors.ts` - puts each error at its field. An error at a field
  the form does not show goes to a toast with the field's name from the model, such as `seo_title`.
- `src/admin/cms/document-drawer-form/document-drawer-form.tsx` - edits a section of a singleton and a
  row of a list. It sends the fields of its sections alone, but takes its defaults and its schema from
  the whole collection, areas included.
- `src/admin/cms/document-edit-form/document-edit-form.tsx` - edits a document of a list and a
  singleton. It shows and sends every section.
- `src/admin/cms/document-edit-form/config.ts` - the form's schema refuses an empty required field of
  the form before anything is sent. `buildCreatePayload` then leaves out every `null`, and
  `buildUpdatePayload` every area the editor did not change.
- `src/admin/cms/common/document-validation/document-validation.tsx` - sends every field of the form to the
  `validate` route, and an error of any of them stops the save.
- `src/admin/cms/common/hooks/use-slug-fill.ts` - writes a slug into the form while the editor types its
  source, whatever section the slug is in.
- `react-hook-form`, `reset(undefined, { keepValues: true })`, which the page calls after a save - keeps the
  values the form opened with as its defaults, not the saved ones.
- `src/admin/cms/document-create-form/config.ts` - the create form of a list shows the required fields
  alone, and no areas.
- `src/admin/cms/route-page/route-page.tsx` - draws a singleton edited on its page as one card without
  values (S7 of sub-singleton-areas).
- `src/admin/cms/page-sections/utils/list-section-cards.ts` - leaves out a section of areas alone.
- `src/admin/cms/common/utils/build-document-value.ts` - hands a host's component the values in the
  form's shape: a media field as its id or URL, a date as a `Date`. A read answers a media record and a
  text.

**Elsewhere**

- `.ai/specs/references/local/payload-4-beta-7-analysis.md`, "1.2 Globals" - a Payload global is one
  document with one form. Its [tabs](https://payloadcms.com/docs/fields/tabs) only group fields on the
  screen.
- [Sanity's singletons](https://www.sanity.io/docs/studio/create-a-link-to-a-single-edit-page-in-your-main-document-type-list)
  are documents with a fixed id, edited in one form.
- Netlify's project settings (a screenshot from the user, 2026-12-15) show a card per section, each with
  its values and its own button. One card links to a page of its own.
- `@medusajs/dashboard`, `src/routes/store/` - Medusa's own **Settings > Store** mixes two ways of editing
  one record. The **Store** card opens a drawer (`store-edit`), while **Currencies** and **Locales** open a
  full-screen modal (`store-add-currencies`, `store-add-locales`). Each form sends only its own part
  through the same `useUpdateStore`. Each card opens its own section alone.
- `@medusajs/dashboard`, `price-list-create-form.tsx` and its `schema.ts` - Medusa checks one tab of a form
  by a schema of that tab's fields, cut with `pick()` from the form's schema.
- **Inference:** neither CMS has drawers per section, so neither needs this option. Medusa has both ways
  on one page, and the plugin's settings follow Medusa's.

## Target Behavior

**Where a section opens**

- A section with areas always opens on a page. The config sets nothing for it.
- A section without areas opens in a drawer or on a page. It takes `edit: "drawer"` or `edit: "page"`, and
  without it the singleton's `admin.edit`, whose default stays `"drawer"`.
- The route's page shows one card per section, each in its column, with the section's values. A card
  shows an area by its label and its number of blocks.
- **Edit** opens the section alone: in its drawer, or on a page of its own with its own **Save**.
- The one exception is `admin.edit: "page"` on the singleton: the sections that name no `edit` share the
  singleton's page and its one **Save**, and **Edit** of each of them opens that page.
- A route still shows singletons and lists together, such as settings with a table of links under them
  (user, 2026-12-15). A list keeps its table, its place and column on the route, its buttons, and its own
  `admin.edit`, which opens a row on its page or in a drawer.

**What a save needs**

- A section is a validation scope. A tab, a collapsible or a group with `validationScope: true` is a scope of
  its own, and its fields leave the section's scope. Each field and area is in exactly one scope.
- A save passes while a scope the editor did not change has a required field empty. In a collection without
  drafts the document is live at once, without that field.
- Once the editor changes one field of a scope, every required field of that scope has to be filled.
  Emptying a required field is such a change, so a filled required field of a section cannot be emptied
  later.
- A tab, a collapsible or a group with `validationScope: true` passes empty or complete: a save may empty all
  of it, and refuses it only while some of it is filled and a required field is not.
- A save is one write. When one scope is refused, nothing is saved, and the errors of every changed scope
  show at once.
- With `validationScope: "document"` on the collection, every save needs the whole document, as today.
- **Publish** and the create of a list's document always check the whole document.
- The rule is the same for a list and a singleton, with drafts and without.

**What tells the editor**

- An error shows at its field. A tab that is not open and a closed collapsible count the errors inside.
- A card says when its section is incomplete. In the form, so does a tab or a collapsible that is a scope of
  its own and is filled in part.
- Such a part names the fields it needs once anything in it is filled.

## Proposed Solution

### Decisions

- **E1. A section of a singleton names its own `edit`, over the singleton's (user, 2026-12-15).** A drawer
  is how editors edit settings in Medusa, and the page has room for blocks and long content. One
  singleton may need both.
  - Rejected: two singletons on one route. It already works, and stays right for content that is
    separate. It is not a reason to split one document.
- **E2. One document, saved by section (user, 2026-12-15).** The sections split the Admin's form, never
  the table or the store's read.
- **E3. A required field binds the save of its scope, not the document (user, 2026-12-15).** The server
  checks every scope a save touches, whole, and refuses the save for nothing outside them. An incomplete
  document may go live.
  - Rejected: only the fields the body has checked. A client that leaves a required field out would save
    its scope without it, and the server has to hold the rule by itself.
  - Rejected: the whole document checked at every save, with no choice. It blocks one section by another,
    and two drawers with required fields block each other for good.
  - Rejected: the required fields of all sections in one drawer or on the page. The plugin would decide
    the layout for the developer.
  - Rejected: a form that adds the sections with an empty required field. The editor opens one section
    and gets two.
  - Rejected: a document kept as a draft until it is complete. The user decided that an incomplete
    document may go live.
- **E4. Drafts mean the whole document on its page (user, 2026-12-15).** **Publish** checks the whole
  document, as "required to publish" would mean nothing otherwise. A new document of a list is checked
  whole too, as one form creates it.
- **E5. Every section has its card on the route's page (user, 2026-12-15).** The mode decides only what
  **Edit** opens. This replaces the first form of S7 of sub-singleton-areas, one card without values for a
  singleton edited on its page. A singleton then looks the same in every mode.
- **E6. A section with its own `"page"` opens on a page of its own (user, 2026-12-15).** **Edit** opens what
  its card shows and nothing else, as a drawer does and as the cards of Medusa's **Settings > Store** do.
  The page is at `/app/cms/<route>/<collection>/singleton/<section>`, under the address of the
  singleton's page (S5 of sub-singleton-areas). A host that wants one form with one **Save** sets `"page"`
  on the singleton. So under `admin.edit: "page"`, a section that names `"page"` itself leaves the shared
  page, and the docs say so.
  - Rejected: one page for all sections with `"page"`. Two cards would open the same form.
- **E7. `edit` is for a singleton's sections, and `validationScope` for every collection (user,
  2026-12-15).** A list's document still opens whole in the Admin, as its collection's `admin.edit` says,
  and the plugin refuses `edit` on a list's section. The scopes work the same in a list and in a singleton,
  so there is one check. A later UI that edits part of a list's document needs no new contract.
- **E8. A rule over several fields reads the whole document, and its error belongs to the field it
  names (user, 2026-12-15).** The fields may be in different scopes. The rule gets the sent values over the
  stored ones. In a singleton it refuses the save when its `path` names a field of a touched scope, or names
  none. An error at a field of another scope waits for that scope's save, as a missing required field does
  (E3).
  - In a list, the rule refuses the save whatever field its `path` names, as today. A list's form shows
    every field, so the editor can always reach the error, and its document was complete when it was
    created.
  - Rejected: a rule that sees one scope alone. The layout of the form would decide which rules a
    document keeps.
  - Rejected: a rule that waits until every field of the document fits. A broken rule inside section A
    would pass while section B is incomplete, and then refuse the save of section B.
- **E9. A section with areas always opens on a page, with no setting (user, 2026-12-15).** A drawer has no
  blocks, so the config has nothing to choose there. The option is for a section without areas, such as
  one with a long text. This replaces the first form of S2 of sub-singleton-areas, where a
  singleton with areas had to set `"page"`.
  - Rejected: no option at all, areas alone deciding. A long text without areas may need a page too.
- **E10. The config says what a save checks, and the client names nothing (user, 2026-12-15).** The fields
  and areas in the body give the scopes, as the config places each of them in one. Each such scope is
  checked whole. The API and the workflows get no new key.
  - Rejected: a `mostra_sections` key in the body with the sections the client saves. The client would
    choose the check. A client that left the key out would get the whole document checked, though the
    config lets its scopes be saved apart.
  - The cost: a script that changes one field of a list's document no longer hears of a missing field in a
    scope it did not touch. A host that needs the whole document sets `validationScope: "document"`.
- **E11. A singleton's section key is safe in an address (user, 2026-12-15).** The key names the section in
  the address of its drawer or page. It takes lowercase letters, digits, `_` and `-`. Every key is already
  required and unique in its collection (`validateSectionKeys`), and two collections may use the same one.
  An editor sees the `label`, never the key. A list's section keeps any key.
  - Rejected: any text, encoded in the address. A link a host writes by hand stays as plain as a slug.
- **E12. A rule that reads several scopes takes `null` (user, 2026-12-15).** A scope nobody has filled
  gives the rule `null`. When the rule's object does not accept it, Zod never runs the rule and a broken
  rule passes. So the plugin refuses a config where a rule of a singleton names fields of more than one scope and
  one of those fields does not accept `null`.
  - Rejected: the same only in the docs. The failure is silent.
  - **A rule inside one scope is not checked with the config (user, 2026-12-16).** A rule over a part with
    `validationScope` that does not take `null` refuses the save of the empty part with Zod's message. In a list
    it refuses the saves of other scopes too, while the stored part is empty. The failure shows at the save, so
    the plugin describes it on `serverValidation` and does not refuse the config.
  - **Zod says whether the rule runs (user, 2026-12-16).** `isReadableByRule` gives Zod the field's schema with
    `null` and sees whether a `refine` over it runs. So a schema that turns `null` into a text passes, such as
    `z.coerce.string()`, and a named one that refuses `null` does not.
    - Rejected: the answer read from JSON Schema. It misses a schema with `.meta({ id })`, and refuses
      `z.coerce.string()`, `.catch()` and `z.preprocess()`, which work.
    - Rejected: `safeParse(null)` of the field's schema. It refuses a field with a `refine` of its own, though
      the rule still runs.
  - **A stored value the rule cannot read is `null` for it (user, 2026-12-16).** In a singleton, the rule gets
    `null` for a field outside the checked scopes whose stored value its schema refuses by type, such as an
    option the config has dropped. Zod would not run the rule otherwise, and its issue at that field is left out
    (E8), so a broken rule would pass. A list refuses such a save with Zod's message, as before.
    - Rejected: `null` for a value that no longer fits its field. A text field whose rule has a list of values
      stays broken, and a rule that reads any text loses the stored one.
  - **A model's rule is a `z.object()` with `refine` or `superRefine` (user, 2026-12-16).** Nothing is around the
    object, on a block too. The plugin reads the fields from the object, and a rule checks values and never changes
    them, so a transform around it does nothing.
    - Rejected: a plain function in place of the schema. Medusa, the Admin and the plugin all use Zod.
    - Rejected: a rule on a section, a tab or a group. The layout would decide which rules a document keeps (E8).
- **E13. A scope includes its areas (user, 2026-12-15).** An area belongs to the scope of its section. In a
  singleton, an area of a touched scope that the body leaves out is checked by its stored number of blocks,
  against `minRows` and `maxRows`. Its blocks are not checked again, as their own save checked them.
  - A list keeps today's check of the sent areas alone. Its create form shows no areas, so a new document
    may have none, and a later save of its title must still pass.
- **E14. A slug follows its source across scopes (user, 2026-12-15, the edit added after).** A singleton's
  first save fills every empty slug whose source it has, as a create does today. An edit fills every slug that is
  stored empty, from the source in the body or else the stored one (user, 2026-12-16). Only what the client sent decides the touched
  scopes, and a slug the form wrote by itself is no change of the editor's. The filled slug is checked by its
  own field, without the rest of its scope.
  - **A slug is a scope of its own wherever the form shows it (user, 2026-12-16).** Any field of `type: "slug"`
    counts, whatever its name. A slug the server fills no longer makes the part around it filled, so a part with
    `validationScope` can be emptied. A slug the editor changes is sent and checked alone. With
    `validationScope: "document"` it stays in the one scope.
    - A singleton's rule that reads a slug and another field reads two scopes, so it takes `null` (E12).
    - Rejected: a slug that does not count in an empty part, and stays in its scope otherwise. A changed slug
      would still need the fields beside it.
    - Rejected: a place in the side column that the plugin gives to every slug. A drawer has no such column, and a
      host may want the slug under the title. A section with `position: "side"` already does it.
  - Rejected: the filled slug sent with the source by the form. The server builds it from the same source.
- **E15. The host sets the scopes in the layout (user, 2026-12-15).** `validationScope` on a collection is
  `"section"`, the default, or `"document"`. On a tab, a collapsible or a group, `true` takes that part out of
  the section's scope. A field belongs to the nearest such part around it. A row and a component node take no
  key, as they only place fields. A section needs none, as it is a scope already.
  - Rejected: a group named on each field, such as `validationGroup: "delivery"`. It could join fields of
    distant places, and an editor would not see why a save is refused.
  - Rejected: every tab a scope by default. A host's required field would stop blocking without a word in
    its config.
  - Rejected: Zod's own `pick()` on a host's schema. It throws on a schema with a rule, and the plugin
    already builds the document's schema from its fields.
  - **Such a part passes empty or complete (user, 2026-12-15, after the walkthrough).** A tab nobody filled
    passes a save of another tab, so the same tab has to pass once the editor emptied it. A switch that is
    off counts as empty. A part that holds a column the model requires never passes empty, as no row can be
    written. A section has no such choice, or a page could lose its title and its slug together. A publish
    and the create of a list's document still need every required field.
    - Rejected: `serverPublishValidation` in the host. A collection without drafts has the same problem, as
      each of its saves is checked as a publish.
  - **A field with its `defaultValue` counts as empty (user, 2026-12-16).** The first save of another section
    stores the defaults of this part, though nobody filled the part in. This holds for a nullable column too,
    and a switch that is on by default counts as empty both on and off. So a default an editor picked on purpose
    does not make the part's required fields needed either. A `NOT NULL` column sent empty is still refused with
    `Required`.
    - Rejected: such a part never passes empty. One field with a default would take the choice from the whole
      part.
  - A block is checked whole, and a layout node of a block takes no `validationScope`. Scopes inside a block
    are left for later.
- **E16. An error names its field, and the config gives the place (2026-12-15).** The answer of a save and of
  the `validate` route keeps its shape, `<path>: <message>`. A field is in exactly one section, and in one
  tab of it at most, so the Admin finds both from the config it already has.
  - Rejected: the section and the tab in the answer. They would repeat the config, and a block's error
    would need the place of every level.
- **E17. A form sends only the scopes the editor changed (user, 2026-12-15).** One **Save** may cover
  several scopes: the tabs of a drawer, the sections of a page, a list's document. If the form sent them all,
  the server would check them all, and a scope smaller than the form would have no effect.
  - A scope is sent whole, its empty fields as `null`, so the server sees what the editor sees.
  - When nothing changed, the form checks and sends everything it shows. A drawer's **Save** is never
    disabled, and an untouched form with an empty required field must not pass.
- **E18. A part that is a scope of its own says what it needs (user, 2026-12-15, rewritten after the
  walkthrough).** Such a part passes empty or complete (E15), so whether a field is required depends on
  the fields beside it. The form says so in three ways, never with the word "scope":
  - A hint under the description of the tab, the collapsible or the group names the required fields by their
    labels. It shows in a part with a required field and at least one other field.
  - The label of such a required field says "(Required to publish)" while the whole part is empty, or
    "(Optional)" in a collection without drafts. Once something in the part is filled, the label has no
    suffix, as of any required field.
  - A tab or a collapsible shows "Incomplete" while something in it is filled and a required field is not. An
    empty part has no mark, as it is a valid state.
  - The error of such a required field goes as soon as the part is empty again, without a save (2026-12-16). A
    change in the part checks again the fields that show an error, and brings no new one.
  - Any other part and a section need no hint. Their required fields are always required, the label says so,
    and a refused save shows the error and the count. The create form shows none of the three, as a create
    needs every required field.
  - Rejected: the hint alone. The label beside it would still call the field required in an empty part.

- **E19. A form opens with what the server holds at that moment (user, 2026-12-16).** The dashboard keeps an
  answer in the browser and takes it as fresh for 90 seconds. A form that opened with it could write old values
  over a colleague's. So every page reads its documents again when it opens, and a form waits for that read. The
  cost is a short spinner each time a form opens.
  - Once open, a form stays open while its document is read again, as after a first save that a colleague was
    ahead of.
  - Without drafts, two editors with the same form open at once still write over each other, in the scopes both
    of them changed.
  - Rejected: the form opened with the kept answer and opened anew when a newer one comes. The editor may have
    typed by then.

- **E20. A form is locked while an action on a document runs (user, 2026-12-17).** A save finds the blocks it
  uploads files for and gives ids to by their place in the list. When the editor moved or removed a block
  before the answer came, another block got its id, or its picture. So from a click on **Save** to the answer
  the fields are disabled, and no block can be added, moved or removed. The same holds for a publish, an
  unpublish, a restore, a discard, a delete and the upload of a file.
  - The button of the action shows a loader, and the other actions wait. **Discard changes** and **Delete** are
    in a menu that closes on a click, so a toast with a loader shows that they run.
  - Every action ends with a toast. A refused save shows one also when its errors are on the fields, as a field
    may be in a closed tab. A save from an outdated form shows its alert with **Reload** in place of a toast.
  - The lock covers the whole browser tab, so a form opened during a slow save of another document waits too.
  - Rejected: a match of the blocks by their content, as it fails for a block the editor types in. A temporary
    id for each new block would be exact, and is needed only if the form saves by itself one day.
  - Rejected: `inert` around the fields. It shows nothing, while every field can already be disabled.

### The save's check

| The write | What the server checks |
|---|---|
| An edit, of a list or a singleton | the scopes the body touches, each whole |
| The first save of a singleton | the scopes the body touches, each whole, and the columns the model requires |
| Either one with `validationScope: "document"` | the whole document |
| The create of a list's document | the whole document |
| A publish | the whole document |

An example: the section `contact` has a required `email` and a `phone`. The section `product` has the tab
**Basics** with a required `title`, and the tab **Delivery** with a `note` and a required `days`. **Delivery**
has `validationScope: true`. Nothing is stored yet.

| The body has | Scopes checked | Result |
|---|---|---|
| `email`, `phone` | `contact` | saved without `title` and `days` |
| `phone` | `contact` | 400 at `email` |
| `title` | `product` without **Delivery** | saved without `days` |
| `title`, `note` | `product` without **Delivery**, and **Delivery** | 400 at `days`, nothing is saved |
| `note`, once `days` is stored | **Delivery** | saved |
| `note` and `days` as `null`, once both are stored | **Delivery** | saved, as all of it is empty |
| `days` as `null`, while `note` is stored | **Delivery** | 400 at `days` |

Without the key on **Delivery**, the body with `title` alone gets 400 at `days`.

**How it is built**

- The registry already walks every section to check its names. It also places each name in its scope, and
  keeps them as `validationScopes`, a list of scopes with their names. One scope has every name with
  `"document"`. The projection for the Admin carries the same list, so the Admin works out no scope itself.
- `listCheckedNames` in `src/lib/document/` turns names into the names to check: every name of each scope that
  has one of them. The step uses it for the names in the body, and the Admin for the changed ones.
- `validateCmsDocumentStep` takes `submitted`, the names in the body before the slugs are filled. It checks
  the whole document when `submitted` is left out, as a publish does, or when a list's document is new. A
  filled slug joins the checked names, and so do the required columns on a create.
- `buildDocumentSchema` takes `checked`, those names. A field outside them has no check of its own,
  neither of its type nor of its schemas, so a stored value that no longer fits blocks no other scope.
- A scope of a part carries `optional: true`, unless the model requires one of its columns.
  `buildDocumentSchema` takes the scopes as `scopes` at a save, and requires no field of an optional scope
  whose fields are all empty. The server and the form run the same code. `verifyDocumentBody` sees the
  body alone, so it lets an emptied field pass, and the step decides over the stored values.
- Scopes have no order. The fields of every touched scope are checked first. Once they all fit, the rules
  over several fields run, with an empty field as `null`. In a singleton, an issue at a field outside
  `checked` is dropped (E8). The rule of a publish runs after the rule of every save unless an issue of the
  first one stays.
- `verifyDocumentBody` runs before the stored document is read. It checks a singleton's create as
  `partial`, as it checks an edit, and leaves the rest to the step.
- `createCmsDocumentWorkflow` and `updateCmsDocumentWorkflow` take the names from their `document`, so a
  host's code that calls a workflow meets the same rules as the API. A restore sends the whole snapshot,
  so every scope is checked.

**The live validation** has the same rule, or it would stop a save the server accepts.
`validateCmsDocumentWorkflow` passes `submitted` too. With an `id`, it checks the sent values over the
document the form edits: the stored row, or the latest version's snapshot over it in a collection with
drafts. There it checks with `shape`, as the save of a draft does. An `id` that names no document answers 404, as
the save does. A taken unique value is reported only when the body sends it or the server filled it.

What the server checks, whatever the client:

| Check | When |
|---|---|
| The type and format of every sent value, unknown keys, and the features of a rich text | every save |
| The required fields and the rules | by the table above |
| The blocks of every sent area, at any depth, with the fields that every save requires | every save |
| `minRows` and `maxRows` of every sent area, at any depth, and the fields that only a publish requires | every save without drafts. With drafts, a publish alone |
| The number of blocks of an unsent area | a save of a singleton that touches its scope |
| A unique value taken by another document, a media value without a record, a relation to a missing document | every save that sends the value |
| A second document of a singleton, and a delete of its document | always refused |
| The host's `validate` hook | every save, with the body as sent and the stored document. The body of a save from the Admin now has the changed scopes alone |

### The Admin

- `pickFormSections` in `src/admin/cms/common/utils/pick-form-sections.ts` reduces a collection to the
  sections a form edits: those sections, and the fields and areas they hold. Both forms take their
  fields, schema, defaults and body from the reduced collection, so neither touches another section. The
  page still hands a host's widgets the whole collection.
- `DocumentEditForm` takes `sections`, the keys it edits, and edits all of them without it.
  `DocumentDrawerForm` takes `sections` as keys too. Both serve lists and singletons, and neither asks
  which one it has. A form of a list gets every section.
- `pickChangedScopes` in the same folder gives the part of the form's values to check and to send (E17). It
  compares them with the values the form opened with or last saved. The form's resolver, its body and the
  live validation all use it, so none of them reports a scope the save would not send. After a save, the
  form takes the saved values as its defaults.
- The document's form stays open after its own save and publish, with the open tab and the open blocks. It
  takes the version's number, a filled slug and the ids of its new blocks from
  the answer. Reading the document again changes none of these, so a save after a colleague's is refused. The
  form opens anew after a restore, a discard, an unpublish and **Reload**.
- Every mutation that writes a document or uploads a file has the key `DOCUMENT_ACTION_KEY`, and
  `useIsDocumentBusy` tells whether one runs (E20). `DocumentFormProvider` hands it to the fields and the blocks
  through `FormLockContext` of the form toolkit, so every form with the provider is locked. A host's component
  gets it as `disabled`.
- `reportServerErrors` in `src/admin/cms/common/utils/` shows why the server refused a save or a publish, for
  all three forms.
- Every form opens through `useFreshRead`, which holds it back until its document was read after the page or the
  drawer opened (E19). `useSingletonDocument` does it for a singleton.
- An area is checked and sent only when its own blocks changed, also when nothing else in the form did.
- After a save, a slug the server filled goes into the form, unless the editor typed one meanwhile. From
  then on it counts as the editor's and follows its source no more, as after a reload.
- `useDocumentValue` gives a host's component the whole document: the values of the form, over the stored
  values of the sections the form does not show. So a component can show or hide its field by a field of
  another section, as that section was last saved. `DocumentFormProvider` takes the whole collection and
  the stored document for it, beside the reduced collection. The stored values go through
  `buildEditDefaults` first, so a component reads one shape, whichever section a field is in.
- An error shows at its field, and the tab or the closed collapsible around it counts it, as today. When
  the form does not show the field, the toast names the place by its labels, "SEO, Address: ..." in place
  of `slug: ...`. This can happen to a slug the server filled in another section (E14).
  `describeErrorPlace` finds the labels in the whole collection. It names a label the section and the
  field share once, and places an error in a block at the document's area.
- A tab and a collapsible show "Incomplete" by the form's values (E18). The toolkit draws the mark and the
  hint, and the form tells it which parts are incomplete and which fields a part needs, so the toolkit
  learns nothing about documents. Only a part whose scope carries `optional: true` gets them. The form tells
  an empty part by the code the check uses. The count of
  errors takes its place when there are errors. The create form of a list shows no mark, as a create is
  checked whole.
- A section in the registry carries `edit`, filled in, and `sharesPage`, which is `true` when the
  section names no `edit` and the singleton's is `"page"`. The cards, the drawer and both pages read these
  two, and never the singleton's `admin.edit`. A list's section carries its collection's mode and
  `sharesPage: false`, and nothing reads them.
- The page of a section is a route of its own, `[slug]/[collection]/[id]/[section]/page.tsx`. It renders
  `DocumentEditForm` with the one section, in the main column whatever its `position`. The header, the
  details on the side and a host's widgets are those of the singleton's page.

## Data Model and Persistence

No change. `mostra_status` of a singleton stays `published` from its first save.

## Contracts

**`validationScope`**

| Where | Value | The scope |
|---|---|---|
| a collection | left out, or `"section"` | each section, without the parts that are scopes of their own |
| a collection | `"document"` | the whole document |
| a tab, a collapsible, a group | `true` | that part, without the parts in it that are scopes of their own |

```ts
{
  slug: "product_settings",
  singleton: true,
  admin: {
    sections: [
      { key: "contact", label: "Contact", fields: ["email", "phone"] },
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: "tabs",
            tabs: [
              { label: "Basics", fields: ["title"] },
              { label: "Delivery", validationScope: true, fields: ["note", "days"] },
            ],
          },
        ],
      },
    ],
  },
}
```

A field's `serverValidation` still says whether it is required. `validationScope` says only which saves
check it. `"document"` stands beside `fields`, as it is a rule of the data. `true` stands in the layout, as
it follows a part of the form.

**`edit`**, in `LayoutSectionConfig`:

| Section of a singleton | `edit` left out | `edit: "drawer"` | `edit: "page"` |
|---|---|---|---|
| without areas, `admin.edit` is `"drawer"` | its drawer | its drawer | a page of its own |
| without areas, `admin.edit` is `"page"` | the singleton's page | its drawer | a page of its own |
| with areas, `admin.edit` is `"drawer"` | a page of its own | refused | a page of its own |
| with areas, `admin.edit` is `"page"` | the singleton's page | refused | a page of its own |

A list's section takes no `edit`.

```ts
admin: {
  sections: [
    { key: "shipping_returns", label: "Shipping and returns", fields: ["shipping_returns"] },
    { key: "faq", label: "FAQ", fields: [], areas: ["faq"] },
  ],
}
```

Config errors:

The plugin checks the config when the CMS is first used, not when Medusa starts. So Medusa starts with a config
the plugin refuses, and every CMS route then answers the error. Only the table names are checked at start, until
[sub-config-start-check](../2026-11-21-sub-config-start-check.md) is built.

- A section with areas that names `"drawer"`: `<path>: admin section [<index>] has areas, so it takes no
  "edit" "drawer", as a drawer has no blocks`.
- `a singleton with areas needs admin "edit" "page"` goes away. A singleton's `admin.edit: "drawer"` is
  the default of its sections without areas.
- A list's section with `edit`: `<path>: admin section [<index>] takes no "edit", as a list's document is
  edited whole`.
- An unknown mode: `<path>: admin section [<index>]: "edit" needs "page" or "drawer"`.
- A singleton's section key with any other character: `<path>: admin section key "<key>" takes lowercase
  letters, digits, "_" and "-" only, as it is part of an address`.
- A column the model requires, in a singleton edited in more than one place: `<path>: "<field>" is
  required by its column, which blocks the first save of every other section. Make the column nullable
  and keep the field's "serverValidation"`.
- A rule of a singleton over fields of more than one scope that does not accept `null` (E12):
  `<path>: "<key>" reads "<field>", which is empty until its validation scope is saved, so the rule must take null for it`.
- A rule of a collection or a block that is no `z.object()`, or has a transform or a preprocess around it (E12):
  `<path>: "<key>" must be a z.object() of the model's fields, without a transform or a preprocess around it`.
- An unknown value on a collection: `<path>: "validationScope" needs "section" or "document"`.
- A value other than `true` on a part: `<path>: a <node> "<label>" takes "validationScope" true only`.
- The key on a part while the collection has `"document"`: `<path>: a <node> "<label>" takes no
  "validationScope", as the collection checks the whole document`.
- The key on a section, a row or a component node: `<path>: a <node> takes no "validationScope"`. On tabs
  in place of one tab: `<path>: tabs take no "validationScope"`.
- The key on a layout node of a block: `<path>: a <node> "<label>" takes no "validationScope", as a block is
  checked whole`.
- `"document"` on a singleton whose required fields, or areas with `minRows`, are in more than one place:
  `<path>: "validationScope" "document" needs the required fields in one place, as their forms would block
  each other`.

Each section edited alone is one place, and the sections that share the singleton's page are one together.

The projection: `ClientCollection` carries `validationScopes`, and every section of its `admin.sections`
carries `edit` and `sharesPage`.

The Admin addresses:

| What opens | Address |
|---|---|
| A section in its drawer | `/app/cms/<route>/sections/<collection>/<section>/edit`, as today |
| A section on its own page | `/app/cms/<route>/<collection>/singleton/<section>` |
| The sections that share the singleton's page | `/app/cms/<route>/<collection>/singleton`, as today |

The Admin API: the bodies, the answers and the events keep their shape. An edit, and a singleton's first
save, are refused for less than before.

The Store API: the shape does not change, but a published document of a collection without drafts may
hold `null` in a required field. A storefront handles each field as one that may be empty.

Rules of a model: today a rule runs only once every field of the model fits. It now runs once every field
of the touched scopes fits, so it may get `null` in a required field of another scope.

The `validate` hook: `input.document` has what the client sent, as today. A save from the Admin used to send
every field of its form, and now sends the changed scopes. A handler that needs another field reads it from
the stored `document`.

## UI/UX

- A card shows a badge while its section has a required field empty, or an area with fewer blocks than its
  `minRows`: "Incomplete", in Polish "Niekompletna". A required field of a part that is a scope of its own
  counts only while something in that part is filled.
- A tab and a collapsible that are scopes of their own show the same while they are filled in part, in
  Polish "Niekompletne", beside their label.
- The hint of such a part (E18): "If you fill in anything here, also fill in: SEO description", in Polish
  "Jeśli wypełnisz tu cokolwiek, uzupełnij też: Opis SEO". Several fields are separated by commas.
- A card's row of an area shows its number of blocks, "2 blocks", in every plural form Polish has, and
  the dash of an empty value without blocks.
- The header of the singleton's page, its note and its **Save** stay as they are, and a section's page has
  the same header. The section's label titles its card under it.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The first save of section A, with a required field in section B | the document is created and live, without B's field | HTTP test |
| A save of section B with its required field empty | 400 at the field, nothing is written | HTTP test |
| A save of section B that leaves out its required field, never filled before | 400 at the field | HTTP test, for the first save and a later one |
| The same save once the field is stored | passes, the stored value stays | HTTP test |
| A field of the section, while a tab that is a scope of its own misses a required field | passes. The tab shows "Incomplete" when something in it is filled | unit test of the step, Admin walkthrough |
| A field of one tab, while another tab of the same scope misses a required field | 400 at that field, and its tab shows the count | unit test of the step, Admin walkthrough |
| An optional field filled in a tab that is a scope of its own, its required field empty | 400 at the required field | unit test of the step, Admin walkthrough |
| A tab that is a scope of its own, emptied field by field, each save after the other | passes once the whole tab is empty, and is refused while an optional field is left without the required one | unit tests of the step and of the form's schema, Admin walkthrough |
| A tab that is a scope of its own, its required field empty and another field with its `defaultValue` | passes, and neither the tab nor the card shows "Incomplete" | unit tests of `isInEmptyScope`, `describeScope`, `isSectionComplete` and of the step, Admin browser test |
| The first optional field filled in an empty tab that is a scope of its own | the required field's label loses "(Required to publish)", and the tab shows "Incomplete" | unit test of the helper, Admin walkthrough |
| The tab filled in part, refused at a save and emptied again | the error and the tab's count go at once | Admin browser test |
| The same tab empty at a publish | 400 at its required field | unit test of the step |
| A change undone before the save | its scope is not sent | unit test of `pickChangedScopes` |
| **Save** of a drawer where nothing changed | the form checks and sends everything it shows | unit test of `pickChangedScopes` |
| Two changed scopes, one of them refused | nothing is written, and the errors of both show | HTTP test |
| A second save of the same page, without a reload | only what changed since the first one is sent | unit test of `pickChangedScopes`, Admin walkthrough |
| A field, or a block moved or removed, while a save or a publish runs | the fields and the buttons are disabled until the answer comes (E20) | Admin browser test |
| A value typed after a save, before the page reads the document again | it stays, and the next save sends it | Admin browser test |
| A save the server refuses | the form is open again with what the editor typed, and a toast says it failed | Admin browser test, unit test of `reportServerErrors` |
| The editor leaves the page while a delete or a discard runs | the toast with the loader still turns into its result | Admin browser test |
| A rich text while the form is locked | it cannot be edited, and its text does not move | Admin browser test |
| A new block changed after its first save, without a reload | it is saved under the id the first save gave it | unit tests of `listNewBlockIds` and `applyNewBlockIds`, Admin browser test |
| A colleague saves right after the editor's own save | the editor's next save is refused and keeps what they typed. **Reload** opens the colleague's version | Admin browser test |
| A form opened again after a colleague saved, without a reload of the Admin | it opens with the colleague's values, on a page and in a drawer | Admin browser test |
| A collapsible with the key inside a tab with the key | two scopes, each field in the nearest one | registry unit test |
| Any save with `validationScope: "document"` | the whole document is checked | unit test of the step |
| An error at a field the form does not show | a toast with the section's and the field's label | unit test of `describeErrorPlace` |
| A singleton's first save with an empty body | the document is created, unless a column the model requires is missing. The Admin never sends it for a section with a required field, as the form refuses the empty field | unit test of the step |
| An edit of a list's document with one field, while another scope misses a required field | passes | unit test of the step, HTTP test |
| The create of a list's document without a required field | 400, as today | existing HTTP tests |
| A publish with a required field empty | 400, as today | existing HTTP tests |
| A required field added to the config of a saved singleton | the other sections still save, B's card shows the badge | unit test of the step |
| A stored value that no longer fits its field, such as a removed option | the other sections still save | unit test of the step |
| An unsent area with fewer blocks than `minRows`, in a touched section of a singleton | 400 at the area | unit test of the step |
| The same in a list | passes, as today | unit test of the step |
| A rule over two fields of section A, broken, while section B is incomplete | 400 at the field the rule names | unit test of the step |
| A rule over fields of sections A and B, broken by a save of A, its `path` in A | 400 at the field | unit test of the step |
| The same rule with its `path` in B | A saves, and the next save of B is refused until the rule passes | unit test of the step |
| The same rule with its `path` in B, in a list | 400 at the field | unit test of the step |
| A rule whose issue names no field | 400 at every save, shown in the toast | unit test of the step |
| A rule of a singleton over two scopes that does not accept `null` | the config is refused, and the message names the field | registry unit test |
| The same rule with `z.coerce.string()` or `.catch()` on the field | the config is taken, and the rule runs | registry unit test, unit test of `isReadableByRule` |
| A rule of a singleton over A and B, whose stored value in B is an option the config has dropped, and a save of A | the rule runs with `null` for that field | unit test of the step |
| A drawer of A whose field a rule compares with a stored field of B | the live validation compares it with the stored value, and shows no false error | HTTP test of the `validate` route |
| A component that reads a field of another section | it gets the stored value, or an empty one before the first save | unit test of the document's value, Admin walkthrough |
| A `placeholderFrom` that names a field of another section | no placeholder, as between two drawers today | none, a known limit |
| A first save whose section has the source of a slug in another section | the slug is filled and checked, and the rest of its section is not | unit test of the step |
| A slug and a required field in a tab that is a scope of its own, both emptied while the title is stored | passes. The slug is built from the title again, and the required field is empty | unit test of the step, Admin browser test |
| A slug changed alone, while a required field of its section is empty | passes, and only the slug is sent | unit tests of the step and of `pickChangedScopes`, Admin browser test |
| A title typed in a list's document, while the empty slug in another scope follows it | the slug's scope is not sent, and the server fills the slug | unit tests of `pickChangedScopes` and of `prepareCmsDocumentInputStep`, Admin walkthrough |
| A document stored with a title and no slug, and an edit that sends neither | the slug is built from the stored title, and the form shows the saved one | unit test of `prepareCmsDocumentInputStep` |
| A slug sent empty whose source is in another section | an edit builds it from the stored source. Before the source is saved, the slug stays empty | existing unit tests of `prepareCmsDocumentInputStep` |
| The create of a singleton through the API without a column the model requires | 400 at the field | existing HTTP test, the FAQ without its title |
| Two editors save two sections of a saved singleton | both saves stay, as each sends its own fields | HTTP test |
| Two editors save two sections before the first save | the second create answers 400. The drawer reads the document, keeps what was typed, and its next save passes. The page shows **Reload** | Admin browser test |
| A row of a list edited in a drawer, a list's document with drafts and one without | each saves the changed scopes, and the rest stays as stored | Admin walkthrough |
| A route with a singleton and a list | the singleton's cards and the list's table, in the route's order and columns, and a row opens as before | existing registry tests of routes, Admin walkthrough |
| A drawer opened by its address for a section with `"page"` | the error boundary | Admin browser test |
| The singleton's page opened by its address when no section shares it | the error boundary | Admin browser test |
| A section's page opened by its address for a section with `"drawer"`, one that shares the singleton's page, or an unknown one | the error boundary | Admin browser test |
| A drawer of a singleton whose area needs at least one block | saves, as the drawer holds no area | unit test of `pickFormSections` |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A storefront reads a required field that is empty and breaks | medium | storefront | `docs/store-api.md` and `docs/fields.md` say that a field may be empty, and the changeset names the change | a storefront written before the change |
| The plugin refuses a singleton after the update that it takes today: a key such as `shippingReturns`, a `NOT NULL` column with sections in several drawers, or a rule over two scopes that does not accept `null` | medium | host's backend | each message says what to change, and the changeset lists the three cases | a host that updates without reading it |
| A change to the forms breaks the edit of lists, which share them | high | Admin | Phase 2 has two parts, the sections and then the changed scopes, and each ends in a walkthrough of every kind of list | a case the walkthrough misses |
| A host's `validate` hook reads a field from the body that a save from the Admin no longer sends | medium | host's backend | `docs/events-and-hooks.md` says to read the stored document under the body, with an example, and the changeset names the change | a handler that skips its check in silence |
| A new required field in the config of a list no longer blocks the save of the documents that miss it | low | content | `docs/fields.md` says when a required field is checked, and `"document"` keeps the earlier behavior | an old document stays without the field until its scope changes |
| A rule accepts `null` in its object but reads it without a check, and throws | low | host's backend | `docs/validation.md` says that a field of another scope may be `null`, with an example | a save answers 500 until the host fixes the rule |
| An editor leaves a section incomplete and does not notice | low | content | the badge on the card | the badge shows only on the route's page |
| A host changes a section's key, and its links still use the old one | low | host's Admin | `docs/collections.md` says to keep a key once it is used, and that the `label` is free to change. No stored data holds the key | links outside the host's code |
| A change in section A breaks a rule whose error belongs to section B, and nobody sees it until B is saved | low | content | `docs/validation.md` says to keep fields that depend on each other in one scope, or to name the field the editor should fix | a rule over two sections, and two saves at the same moment |
| Later features have to cover two ways into one document, such as a takeover of editing | low | Admin | a section's mode is read in one place, the registry's `edit` | each such feature covers both |

**Rollout:** the phases go out in one release, and each one leaves the repository working. Without `edit`
on a section, every singleton without areas keeps its mode. The check by scope and the cards of E5 apply to
every host at once. A host that wants the earlier check sets `validationScope: "document"`. The three
configs of the second risk above may be refused in a host that works today, and its CMS routes then answer the
error. No migration is needed.

**Rollback:** on the earlier version, a host removes `edit` and `validationScope` from its config and sets
`"page"` on a singleton with areas. The earlier version checks the whole document again, so a singleton saved
incomplete refuses every save until its required fields are filled. Two drawers with required fields then
block each other. The host moves such a singleton to `admin.edit: "page"` and fills it there.

## Dependencies

- `sub-singleton-areas`: the singleton's page, the form from `null`, and areas in a singleton. Its
  walkthrough and its HTTP test end before Phase 1 starts, so a problem found here is not one of its own.
  Both go out in one pull request, and the changeset is written once, here.
- This sub-spec settles "Saving part of a document without drafts while a required field is empty" of the
  main spec's Implementation Order (E3).

## Acceptance Criteria

- [ ] One singleton has a section edited in a drawer and a section with areas edited on its own page.
- [ ] A section with areas opens on a page with nothing set in the config.
- [ ] A singleton with `admin.edit: "page"` still edits its sections on one page with one **Save**.
- [ ] Each form shows its own sections alone, and saves the scopes the editor changed.
- [ ] A save passes while an unchanged scope has a required field empty, the first save included.
- [ ] A tab, a collapsible and a group with `validationScope: true` are checked apart from their section.
- [ ] With `validationScope: "document"`, every save is checked whole.
- [ ] The server refuses a changed scope without its required field, when the field is sent empty and when
  it is left out beside another field of the scope.
- [ ] Every error shows at its field, or in a toast that names its section and field by their labels.
- [ ] The API and the workflows take no new key.
- [ ] **Publish** and the create of a list's document check the whole document.
- [ ] A rule over several fields reads fields of every section, and refuses the save of the scope whose
  field it names. In a list it refuses every save that breaks it.
- [ ] The live validation shows no error the save would not give.
- [ ] Every section has its card, with its values and the badge while it is incomplete. A tab and a collapsible
  that are scopes of their own show the same while they are filled in part.
- [ ] A part that is a scope of its own names the fields it needs, and their labels say when they are required.
- [ ] A list, with drafts and without, in a drawer and on its page, looks as before and saves every change.
- [ ] While an action on a document runs, its form is locked and says so, and a toast gives the result.
- [ ] With a config this spec refuses, the first use of the CMS answers an error, and the message says what to change.

## Phasing

Each phase is a commit of its own, made when the user asks for it. After each one the repository works,
and the user checks it before the next phase starts.

| Phase | What changes for an editor |
|---|---|
| 1. The server | a drawer saves while another section is incomplete |
| 2. The forms | a save needs only the changed scopes, and toasts name the place |
| 3. The cards and the marks | the route's page shows every section, and what is incomplete |
| 4. The config | a section opens in its own way |
| 5. The release | nothing |

Every exit gate includes `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check` and
`yarn test:unit`.

### Phase 1 - The server checks the scopes a save touches

**Goal:** a scope saves on its own, through the API, the workflows and today's drawers.

**Prerequisites:** P1.6 to P1.10 of `sub-singleton-areas` verified.

**Exit gate:** the HTTP tests of P1.5 pass, run by the user. No file under `src/admin/` changed. The config
takes `validationScope`. On a part of a section it has no effect in the Admin yet, as the form still sends
every tab, so a save is never less strict than the config says.

### Phase 2 - The forms send what the editor changed

**Goal:** both forms can edit some of the sections, and a save needs only the changed scopes.

**Prerequisites:** Phase 1.

**Exit gate:** the walkthroughs of P2.4 and P2.7 pass, the lists' part first of all.

- **2a A form edits its own sections.** The forms work as before. Only a toast's text changes.
- **2b A form sends the changed scopes.** This is the one part that changes how every collection saves, so
  it is a commit of its own.

### Phase 3 - A card for every section, and the marks

**Goal:** the route's page shows every section with its values, and the editor sees what is incomplete.

**Prerequisites:** Phase 2.

**Exit gate:** the walkthrough of P3.4 passes. **Edit** opens the addresses of today.

### Phase 4 - Each section opens in its own way

**Goal:** a host mixes drawers and pages in one singleton.

**Prerequisites:** Phase 3.

**Exit gate:** the walkthrough of P4.4 passes in the first host.

- **4a The Admin is ready.** The registry carries each section's mode, and the page of a section exists. No
  config can ask for it yet.
- **4b The config opens.** A section takes `edit`, and a singleton with areas no longer needs `"page"`.

### Phase 5 - The release

**Goal:** a host reads what changed and what to do.

**Prerequisites:** Phase 4.

**Exit gate:** the changeset of both sub-specs is reviewed.

The docs are no step of this spec. They are reviewed against the whole branch once its code is ready for its pull
request, and go out in a pull request of their own, as SDLC.md says (user, 2026-12-16).

## Implementation Plan

### Phase 1

1. **P1.1 - The scopes in the config and the registry**
   - **Outcome:** E15: the server has every field and area in one scope.
   - **Areas:** `src/lib/config/types/layout.ts`, `src/lib/config/types/collection.ts`,
     `src/lib/layout/validate-field-sections.ts`, `src/lib/layout/prepare-field-sections.ts`,
     `src/lib/block/prepare-block-sections.ts`, `src/lib/collection/prepare-collection.ts`,
     `src/lib/collection/types/collection.ts`, `src/workflows/cms/steps/list-cms-collections.ts`, a new
     `src/lib/document/list-checked-names.ts`.
   - **Changes:** `validationScope` in the config, `validationScopes` in the registry and the projection, and
     `requiredColumns` from `isRequiredByModel`. `listCheckedNames` as "How it is built" describes.
   - **Verification:** registry unit tests: the default, `"document"`, the key on a tab, on a collapsible
     inside it and on a group, a field in a row and in a component node, an area, and each error of the key.
     `list-checked-names.unit.spec.ts`.
   - **Verified:** 2026-12-15, the unit tests pass.

2. **P1.2 - The check by scope in the steps and the workflows**
   - **Outcome:** E3, E4, E8, E10, E13 and E14 on the server.
   - **Areas:** `src/lib/document/build-document-schema.ts`, `src/lib/document/find-document-errors.ts`,
     `validate-cms-document.ts` and `prepare-cms-document-input.ts` in `src/workflows/cms/steps/`,
     `create-cms-document.ts` and `update-cms-document.ts` in `src/workflows/cms/workflows/`,
     `src/api/middlewares/verify-document-body.ts`.
   - **Changes:** the `checked` option, the step's `submitted`, the number of blocks of an unsent area
     with the messages the schema gives, and the slug an edit fills when its source is sent and the stored
     slug is empty. The JSDoc of the steps and of both workflows follows.
   - **Verification:** unit tests of `buildDocumentSchema` and of both steps for every row of the edge cases
     that names one. The existing unit tests of the steps pass unchanged: those of the check leave
     `submitted` out, and a stored slug that is filled stays.
   - **Verified:** 2026-12-15, the unit tests pass.

3. **P1.3 - The live validation**
   - **Outcome:** the `validate` route answers what a save would.
   - **Areas:** `src/workflows/cms/workflows/validate-cms-document.ts`.
   - **Changes:** `submitted`, and the stored document under the sent values, read by
     `getCmsDocumentStep` in a named `when()` with an `id`. With drafts, `listCmsVersionsStep` gives the
     snapshot over it, and the mode is `shape`. Without an `id` the check stays as it is.
   - **Verification:** the HTTP tests of P1.5.
   - **Verified:** 2026-12-15, the user ran `singleton-documents` and `admin-cms-documents`, and they passed.

4. **P1.4 - Configs that cannot work**
   - **Outcome:** E12, and `"document"` without forms that block each other.
   - **Areas:** new `list-edit-places.ts`, `validate-scope-rules.ts` and `validate-document-scope.ts` in
     `src/lib/collection/`, and `src/lib/collection/prepare-collection.ts`.
   - **Changes:** `listEditPlaces` lists the places a singleton is edited in, from its `admin.edit`: one per
     section with `"drawer"`, and one in all with `"page"`. The check of a rule reads the rule's keys from its
     JSON schema, as `validateModelSchema` does.
   - **Verification:** registry unit tests: a rule inside one scope passes, a rule over two scopes
     refuses a key without `null`, and the same rule passes with `"document"`. `"document"` passes with the
     required fields in one drawer and refuses two.
   - **Verified:** 2026-12-15, the unit tests pass.

5. **P1.5 - HTTP and workflow tests**
   - **Outcome:** the check is proven through the routes and through the workflows.
   - **Areas:** `integration-tests/modules/test-content/cms-config.ts`,
     `integration-tests/http/cms/singleton-documents.spec.ts`,
     `integration-tests/http/cms/documents-without-drafts.spec.ts`,
     `integration-tests/http/cms/workflows/singleton.spec.ts`.
   - **Changes:** the test settings get a second section with `featured_note`, which takes a
     `serverPublishValidation`, and a rule over `title` and `featured_note`. The tags get a second section
     with `slug` and `description`, for a list's document saved by section. `admin-cms-collections` reads
     the settings' two sections and their scopes. No model changes, so no migration. The specs that create
     the settings with a title or a recipe alone keep passing, as they touch the first section only. The
     unit tests that read the settings' one section follow. A scope smaller than a section is left to the
     unit tests, as the routes do nothing more for it.
   - **Verification:** the user runs in `packages/cms` `yarn test:integration:http` with each of
     `singleton-documents`, `relationships`, `documents-without-drafts`, `admin-cms-documents`,
     `admin-cms-collections`, `workflows/singleton`, `workflows/references`, `workflows/drafts-off` and
     `workflows/validate-hooks`.
   - **Verified:** 2026-12-15, the user ran every file of the list, and they passed.

### Phase 2

#### 2a A form edits its own sections

1. **P2.1 - A form of some of the sections**
   - **Outcome:** the drawer and the page show, check and send the sections they are given.
   - **Areas:** a new `src/admin/cms/common/utils/pick-form-sections.ts`, `document-edit-form/`,
     `document-drawer-form/`, and the two drawer pages, of a section and of a table's row.
   - **Changes:** `pickFormSections`, and `sections` as keys in both forms. `validationScopes` becomes
     required in `ClientCollection`, and the fixture of `translate-collection-list.unit.spec.ts` gets it.
     Phase 1 left it optional, as it changed nothing in `src/admin/`.
   - **Verification:** unit tests of `pickFormSections`, with every section, one section, and an area left
     out, and of the bodies and the schema built from its result. `yarn typecheck:admin`.
   - **Verified:** 2026-12-15, the unit tests and `yarn typecheck:admin` pass.

2. **P2.2 - A component reads the whole document**
   - **Outcome:** `useDocumentValue` reads a field of a section the form does not show.
   - **Areas:** `src/admin/cms/common/document-form-provider/`,
     `src/admin/cms/common/utils/build-document-value.ts`, and the three forms that use the provider.
   - **Changes:** the provider takes the whole collection and the stored document, as "The Admin"
     describes. The create form has no stored document.
   - **Verification:** unit tests of `buildDocumentValue`: a media field and a date of another section have
     the shape of the form's own, and the form's value wins over the stored one.
   - **Verified:** 2026-12-15, the unit tests and `yarn typecheck:admin` pass.

3. **P2.3 - The place of an error outside the form**
   - **Outcome:** an editor reads where an error is, even when the form does not show the field (E16).
   - **Areas:** a new `src/admin/cms/common/utils/describe-error-place.ts`,
     `src/admin/cms/common/utils/set-server-errors.ts`, and the forms that call it.
   - **Changes:** `setServerErrors` takes the whole collection, and writes the toast's lines with the labels
     of the section and the field.
   - **Verification:** unit tests of `describeErrorPlace`: a field of a section, one inside a tab, one
     of a block, and a path no field has.
   - **Verified:** 2026-12-15, the unit tests and `yarn typecheck:admin` pass.

4. **P2.4 - The walkthrough of the sections**
   - **Outcome:** nothing an editor does today broke.
   - **Verification:** the user checks in the first host:
     - a list's document with drafts: create, save, publish
     - a list's document without drafts, on its page and in a row's drawer
     - a singleton in drawers: the first save of one section, then of the other
     - a singleton on its page: a save of a field, then of a block
   - **Verified:** 2026-12-15, the user walked through the list in the first host, and everything worked.

#### 2b A form sends the changed scopes

5. **P2.5 - The changed scopes**
   - **Outcome:** E17, and a slug the form fills by itself changes no scope (E14).
   - **Areas:** a new `src/admin/cms/common/utils/pick-changed-scopes.ts`, `document-edit-form/`,
     `document-drawer-form/`.
   - **Changes:** the resolver and the body of both forms take the changed scopes. After a save the form
     takes the saved values as its defaults.
   - **Verification:** unit tests of `pickChangedScopes`: a change, a change undone, nothing changed, a
     chosen file, a changed block, a slug the form filled and one the editor typed. Unit tests of the schema:
     an unchanged scope with an empty required field passes, a changed one does not.
   - **Verified:** 2026-12-15, the unit tests and `yarn typecheck:admin` pass. Measured in Node on a document
     of 200 blocks and 459 kB: one check of the form took 6.6 ms before, and takes 7.3 ms after a change of
     the title and 13.8 ms after a change of a block.

6. **P2.6 - The live validation of the changed scopes**
   - **Outcome:** no error of an unchanged scope stops a save.
   - **Areas:** `src/admin/cms/common/document-validation/`.
   - **Changes:** the check sends what `pickChangedScopes` gives, and nothing while nothing changed. The
     create form sends every field, as today.
   - **Verification:** `yarn typecheck:admin`, and the walkthrough of P2.7.
   - **Verified:** 2026-12-15, `yarn typecheck:admin` passes. The walkthrough is P2.7.

7. **P2.7 - The walkthrough of the scopes**
   - **Outcome:** a save needs what the config says, in every kind of form.
   - **Verification:** the user repeats the list of P2.4. The host then gives one section two tabs with a
     required field each, for the walkthrough only:
     - without the key, a save of one tab shows the count on the other
     - with the key on the second tab, the first one saves alone
     - an optional field filled in the second tab asks for its required field
     - the second tab emptied whole saves
     - a list's document: a title typed while the slug is empty, and two saves without a reload
   - **Changes:** the walkthrough found that a save opened the document's form anew: a block closed, the first
     tab came back, and text typed right after the save was lost. The form now stays open ("The Admin").
     `listNewBlockIds` and `applyNewBlockIds` in `document-edit-form/` give its new blocks their ids.
   - **Verified:** 2026-12-15, by the browser tests in `packages/cms/integration-tests/admin/` in place of a
     second walkthrough in the host. They cover both lists above, and all 22 pass. The six that describe an open
     form failed before the fix.
   - **After it:** a select can be emptied with **Clear**, the last option of its list (user, 2026-12-15), so a
     part with its own scope that has a select can be emptied again (E15). `admin.clearable` of a select and a
     combobox sets whether the editor can empty it. Left out, they can when the column takes `null`, as the
     write fails on any other. With `true` on such a column, the config is invalid. With `false`, such a part
     cannot be emptied again, which is the host's choice. An option with an empty value is refused too, as
     `Select` throws on it.

### Phase 3

1. **P3.1 - What a card shows**
   - **Outcome:** a section's card has its areas, and says whether the section is complete.
   - **Areas:** `src/admin/cms/page-sections/utils/list-section-cards.ts`, a new
     `src/admin/cms/page-sections/utils/is-section-complete.ts`, and `is-filled.ts` and
     `is-in-empty-scope.ts` in `src/lib/document/`, moved out of `build-document-schema.ts`.
   - **Changes:** a section card carries its areas, and a section of areas alone gets a card. The card tells an
     empty scope by the code the check uses, so `isInEmptyScope` moves here and not in P3.3.
   - **Verification:** unit tests of `listSectionCards`, `isSectionComplete`, `isFilled` and `isInEmptyScope`.
   - **Verified:** 2026-12-15, the unit tests pass.

2. **P3.2 - The cards on the route's page**
   - **Outcome:** E5.
   - **Areas:** `src/admin/cms/route-page/`, `src/admin/i18n/json/`.
   - **Changes:** `SingletonSectionCard` takes the address its **Edit** opens, and draws a row per area and
     the badge. The address follows the singleton's `admin.edit`: the drawer, or the singleton's page.
     `SingletonPageCard` goes away. `buildSectionEditPath` in `route-page/utils/` builds the address.
   - **Verification:** the translations' unit test, a unit test of `buildSectionEditPath`,
     `yarn typecheck:admin`, and the browser tests of the singletons: the cards of both modes, the badge
     before and after a save, and the page **Edit** opens.
   - **Verified:** 2026-12-15, the unit tests, `yarn typecheck:admin` and all 24 browser tests pass.

3. **P3.3 - The hint, the labels and the mark of a part**
   - **Outcome:** E18.
   - **Areas:** `layout-tabs/`, `layout-collapsible/`, `layout-group/` and `i18n/json/` in
     `src/admin/components/manager-form-fields/`, and `src/admin/cms/common/document-form-layout/`.
   - **Changes:** the toolkit's parts draw the hint, and a tab and a collapsible the mark, for what the form
     tells them. The label of a required field follows whether its part is empty. The form uses
     `isInEmptyScope` and `isFilled`, as the card does, so the card and the tab agree once the form is saved.
     Only the part and the labels render again when a field changes, not the whole form.
     `FormLayout` takes `usePartState`, the form's hook that describes a part. `describeScope` and
     `findPartScope` in `common/utils/` work out the description. The hint and the mark count the fields that
     every save requires. A field only a publish requires keeps its label, and the hint names no switch, as
     off is a value a save accepts. A component node gets `required` as the labels show it.
   - **Verification:** unit tests of the helper that describes a part, empty, filled in part and complete, with
     drafts and without, the translations' unit test, `yarn typecheck:admin`, and the browser tests of the
     validation scopes: a tab with the key, a tab without it, and the create form.
   - **Verified:** 2026-12-15, the unit tests, `yarn typecheck:admin` and all 26 browser tests pass. A
     collapsible and a group have no browser test, as the test config has none.

4. **P3.4 - The walkthrough of the cards and the marks**
   - **Outcome:** the cards are right in both modes, and the marks agree with them.
   - **Verification:** the user opens a route with a singleton in drawers, one with a singleton on its
     page, and one with a singleton beside a list. The first host's singletons have required fields since
     P2.7. In its pages, the user fills in and empties the SEO tab, a scope of its own, and sees the hint, the
     label and the mark follow. The SEO tab of its product pages, without the key, shows none of them.
   - **Verified:** 2026-12-17, the user confirmed the cards with their badge and the marks of the SEO tab in the
     first host.

### Phase 4

#### 4a The Admin is ready

1. **P4.1 - A section's mode in the registry**
   - **Outcome:** the cards, the drawer and the singleton's page read the mode from the section.
   - **Areas:** `src/lib/layout/types/layout-section.ts`, `src/lib/layout/prepare-field-sections.ts`,
     `src/admin/cms/route-page/`,
     `src/admin/routes/cms/[slug]/@sections/[singleton]/[section]/edit/page.tsx`,
     `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx`.
   - **Changes:** `edit` and `sharesPage`, both from `admin.edit` for now. The readers of `admin.edit` of a
     singleton move to them. `buildSectionEditPath` takes the section in place of the singleton.
   - **Verification:** registry unit tests, `yarn typecheck:admin`. Every address opens what it opened.
   - **Verified:** 2026-12-15, the unit tests, `yarn typecheck:admin` and all 29 browser tests pass.
     `admin-cms-collections` of the HTTP tests expects both keys too, and has not been run since.

2. **P4.2 - The page of a section**
   - **Outcome:** a section can be edited on a page of its own.
   - **Areas:** a new `src/admin/routes/cms/[slug]/[collection]/[id]/[section]/page.tsx`, and the address a
     card opens, and a new `src/admin/cms/singleton-edit-form/`.
   - **Changes:** the page shows one section with its own `"page"`, and takes `SINGLETON_ID` alone for
     `[id]`. The singleton's page shows the sections with `sharesPage`. Both pages render `SingletonEditForm`,
     which reads the singleton's document. `DocumentEditForm` takes `inMainColumn`, which the section's page
     sets.
   - **Verification:** `yarn typecheck:admin`, and the browser tests of the addresses that open and of those
     that do not. The walkthrough of P4.4 opens the page of a section.
   - **Verified:** 2026-12-15, `yarn typecheck:admin` and all 29 browser tests pass. No config can ask for
     the page before P4.3, so a temporary browser test changed the answer of the collections to open it: from
     its card, alone, in the main column, with a save of its own area. P4.3 adds a lasting one.

#### 4b The config opens

3. **P4.3 - `edit` on a section, and what the config check refuses**
   - **Outcome:** E1, E7, E9 and E11 in the config.
   - **Areas:** `src/lib/config/types/layout.ts`, `src/lib/layout/prepare-field-sections.ts`,
     `src/lib/collection/validate-edit-mode.ts`, new `src/lib/collection/validate-section-edits.ts` and
     `src/lib/collection/validate-required-columns.ts`, and `src/lib/collection/list-edit-places.ts`.
   - **Changes:** `LayoutSectionConfig.edit`, left out of `LayoutBlockSectionConfig`. `validateSectionEdits`
     makes the three checks of a section's mode and the check of a singleton's key. `validateEditMode`
     keeps the check of areas in a drawer for a list alone. `listEditPlaces` follows each section's mode,
     and the check of the required columns uses it. The JSDoc of `admin.edit` and `singleton` follows.
     `prepareSectionEdit` in `src/lib/layout/` works out `edit` and `sharesPage` of one section. The settings of
     the browser tests get a section in a drawer, one on its own page and one on the singleton's page.
   - **Verification:** registry unit tests: each cell of the table in "Contracts", and each error. A list's
     section keeps any key. The FAQ of the test module, whose title is `NOT NULL`, still passes. A browser test
     of a section on its own page: the card that opens it, its save, and the singleton's page without it.
   - **Verified:** 2026-12-15, the unit tests, both typechecks and all 30 browser tests pass.

4. **P4.4 - The walkthrough in the first host**
   - **Outcome:** its product page settings edit shipping and returns in a drawer, and the FAQ on its own page.
   - **Areas:** the first host's `apps/backend/src/cms/config.ts`: `edit: "page"` goes away from the
     singleton. No migration.
   - **Verification:** the user saves each section and sees the other one unchanged, saves one while the
     other misses its required field, and walks through the Admin rows of the edge cases.
   - **Verified:** 2026-12-17, the user confirmed in the first host that each section saves apart from the other.
     The rows of the edge cases were not walked one by one. Their tests pass.

### Phase 5

1. **P5.1 - The changeset**
   - **Outcome:** the release names what changes for a host.
   - **Areas:** `.changeset/`.
   - **Changes:** one changeset for `@mostrajs/cms` with areas in singletons, `edit` on a section,
     `validationScope`, the export of `SINGLETON_ID`, the check by scope, what a `validate` hook gets,
     what an incomplete document means for a storefront, when a model's rule now runs, and the configs the plugin now refuses:
     the three of the risk table, a model's rule with a transform or a preprocess around its `z.object()`, an option
     with an empty value, and the one of `sub-default-values`.
   - **Verification:** a review with `codee-medusa-plugin-delivery`.
   - **Verified:** 2026-12-17, written as `.changeset/singleton-areas-and-validation-scopes.md` for the three sub-specs of
     the branch, and checked against that skill.

## Short Tracker

- `done` - Phases 1 to 5

## Short Changelog

- 2026-12-15 - Written from the walkthrough of `sub-singleton-areas`: a section's own `edit` (E1), one document saved by section (E2), a required field that binds only the save of its section (E3), and a page per section (E6), with no setting for a section with areas (E9).
- 2026-12-15 - Review: the config gives what a save checks, for lists too, and the client names nothing (E7, E10). Rules take `null` (E12), areas count (E13), a slug follows its source (E14), and an error names its field alone (E16).
- 2026-12-15 - Scope: `validationScope` sets what is checked together (E15), a form sends the changed scopes (E17), and a scope that can wait is marked (E18).
- 2026-12-15 - Review: five phases, the server first and the config last.
- 2026-12-15 - Walkthrough: a part that is a scope of its own passes empty or complete (E15), and says what it needs by a hint, its labels and the mark (E18).
- 2026-12-15 - P2.7: the document's form stays open after its own save and publish, and remembers the version its values come from.
- 2026-12-15 - A select can be emptied with **Clear**, and `admin.clearable` sets it for a select and a combobox, so a part that is a scope of its own can be left empty again (E15).
- 2026-12-16 - Review: a form opens only with values read after it was opened, and then stays open (E19).
- 2026-12-16 - Review: a rule inside one scope that does not take `null` is described, not refused (E12).
- 2026-12-16 - Review: the error of a part that is a scope of its own goes once the part is empty again (E18).
- 2026-12-16 - Review: any edit fills a slug that is stored empty from the stored source (E14).
- 2026-12-16 - Review: a slug is a scope of its own wherever the form shows it (E14).
- 2026-12-16 - Review: a field with its `defaultValue` counts as empty in a part that is a scope of its own (E15).
- 2026-12-16 - Review: Zod says whether a rule runs with `null`, a stored value a rule cannot read is `null` for it, and a model's rule is a `z.object()` with nothing around it (E12).
- 2026-12-17 - Review: a form is locked while an action on a document runs, and every action shows a loader and a toast (E20).
- 2026-12-17 - Review: with drafts, only a publish checks `minRows`, `maxRows` and the fields it requires, and a refused config answers its error at the first use of the CMS.
- 2026-12-17 - Done: released in 0.4.0, and the user confirmed P3.4 and P4.4 in the first host. One promise is not kept yet: without drafts, a save does not answer the errors of every changed scope at once. Its fix goes to the main spec's Implementation Order.
