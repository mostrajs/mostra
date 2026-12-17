---
"@mostrajs/cms": minor
---

**Breaking:** a singleton can hold areas and edit each section in a drawer or on a page, a save checks only the sections it changes, and default values come from the config.

**Behaviour changes - read before upgrading**
- The upgrade itself needs no migration. Generate one only when you make a column nullable for a point below, or add areas to a singleton.
- Set the default values of your fields in the config. A `.default()` in a model no longer reaches a field the config lists: a new document or a new block stores `null`, or `false` for a `boolean`. Repeat each such default as `defaultValue`:

  ```ts
  days: { type: "number", label: "Days", defaultValue: 3 },
  ```

  The model's default still fills existing rows in a migration and the columns the config does not list. Stored documents do not change.
- The plugin refuses some configs it took before. Every CMS route then answers `500` with a message that says what to change. `validateConfig(config)` in a test of your project finds them before you deploy:
  - a field on a column that is not nullable, whose only default is in the model. Add `defaultValue`, or a `serverValidation` that refuses `null`. A `boolean` needs neither.
  - a singleton with several sections and a required column that is not nullable, unless its field has a `defaultValue`. Make the column nullable and keep the field's `serverValidation`.
  - a singleton's section `key` with anything but lowercase letters, digits, `_` and `-`, such as `shippingReturns`.
  - a singleton's `serverValidation` or `serverPublishValidation` over fields of several sections that does not take `null` for each of them. A slug is checked on its own, so a rule over a slug and another field of the same section counts too. Add `.nullable()` to the fields.
  - a rule of a collection or a block with anything around its `z.object()`, such as a transform, a preprocess or `.catch()`. `refine` and `superRefine` stay.
  - a `select` or `combobox` option with an empty value. Remove it, as an editor now empties a `select` with **Clear**.
- A `select` on a nullable column now ends its list with **Clear**. To keep an editor from emptying the field, set `admin: { clearable: false }`.
- A save checks the required fields of the sections it changes, not of the whole document. Publishing and the create of a list's document still check everything. To check the whole document at every save, as before, set `validationScope: "document"` on the collection. In a singleton, its required fields then have to be edited in one place, such as with `admin.edit: "page"`.
- In a collection without drafts, the Store API can return `null` in a required field, as its section may not be filled in yet. Let your storefront handle an empty value in every field.
- A `validate` hook gets only the sections the editor changed in `input.document`. To read another field, put the stored document under it: `{ ...document, ...input.document }`. For a published document with drafts, take the waiting draft from `getCmsDocumentWorkflow` first.
- A rule over several fields now runs while a required field of another section is empty, and gets `null` for it. Let the rule take `null`, and check the value before you read it.
- `POST /admin/cms/collections/:collection/validate` with an `id` checks the body over the stored document, and answers `404` when the `id` names no document.
- A field component gets `disabled` also while a save, a publish or another action on the document runs. Pass it to your inputs, or an editor can change a value that is being saved.

**Fixes**
- A form opens with the current content. It could open with values the browser had kept, and save them over a colleague's changes.
- A form stays open after a save or a publish, with its open tab and what you typed meanwhile.
- The form is locked while a save, a publish or another action runs. A block moved during a save could get the picture of another block.
- A singleton's drawer keeps what you typed when a colleague saved the singleton first.
- The check while an editor types no longer reports a rule over two sections because the other section is not in the drawer.
- A block's field that publishing requires is marked as required in a collection without drafts.
- A `combobox` can be emptied and its old value picked again. On a column that is not nullable it has no clear button, as the save failed.
- An empty value in a column that is not nullable is refused with `Required` at its field, not with an error of the database.
- An error at a field the form does not show names the section and the field by their labels, not by the column.
- A document stored without its slug gets one at the next save.
- Saving blocks alone updates the document's `updated_at`.

**Features**
- **Areas in a singleton** - a singleton takes `areas`, as a list does, with the same relations in its model and in the area model. A section with areas opens on a page.
- **`admin.edit` on a singleton, and `edit` on its sections** - `"drawer"`, the default, or `"page"`. With `admin.edit: "page"`, the sections share one page with one **Save**. A section with its own `edit: "page"` gets a page of its own. A singleton without these keys is edited in drawers, as before.
- **`SINGLETON_ID`**, from `@mostrajs/cms/admin-extensions` - builds a link to a singleton's page: `/cms/<route>/<collection>/${SINGLETON_ID}`, with `/<section>` for a section's own page.
- **`validationScope: true`** on a tab, a collapsible or a group - a save takes the part empty or complete, apart from the rest of its section. The form names the fields the part needs.
- **`defaultValue`** - the value a field gets in a new document or a new block, through the Admin, the Admin API and the workflows. The form shows it. Text, number, boolean, date, select, combobox, text list and URL fields take it.
- **`admin.clearable`** on a `select` or a `combobox` - whether an editor can empty the field. By default they can when the column is nullable.
- A singleton's cards show the number of blocks in each area, and **Incomplete** while something the section requires is missing.
- `useDocumentValue` reads the fields of every section, also in a form that shows one of them.
- The widget zones `cms.document.details` and `cms.document.details.side` are on a singleton's pages too, once the document is saved.
