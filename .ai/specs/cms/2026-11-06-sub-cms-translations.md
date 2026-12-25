# CMS Translations

**Date:** 2026-11-06
**Status:** active
**Task:** MOS-16
**Area:** backend | admin
**Related:** [main-spec](./2026-11-04-main-spec.md), D3, D13, D14, D22, D25

> Folder: `.ai/specs/cms/`
> Filename: `2026-11-06-sub-cms-translations.md`

## TLDR

Version 0.0.4 of the plugin (main spec D22). The store answers a document in the language a storefront asks for, and editors translate it in the plugin's Admin. Translations stay Medusa's. The host marks text columns `.translatable()`, and the Translation module stores the values. Query applies them when a store read passes the request's locale. Each language of a document has its own drafts, versions and **Publish**, beside the base language's (T3). Editors translate on the document page, in the same form as the base language, with a language picked in its header (T9).

## Decisions

- **T1. Editors translate in the plugin's Admin (user, 2026-11-17).** A document is edited in one language at a time, and the list shows its languages. Medusa's **Settings > Translations** would show blocks without their page and a `richtext` field as its JSON. The data stays Medusa's: one row per document and per block, and its translations in the Translation module (main spec D3).
- **T2. One sub-spec, one release (user, 2026-12-22).** 1a to 1g ship together as 0.0.4. The store read alone would leave rich text and blocks hard to translate (T1). Refused: releasing 1a on its own.
- **T3. Each language has its own versions (user, 2026-12-22).** A document has one stream of versions for its base language and the layout of its blocks, as today. Each language has one more stream, for its translations. A language's stream has its own drafts, history, **Publish**, **Unpublish**, **Restore** and **Discard changes**, and its own `mostra_base_version`. **Publish** of a language writes its translations to the Translation module, and a draft keeps them off the storefront until then. Refused: one draft with every language. A save would send every language and could pass the 2 MB body limit. A translator's save would refuse the others' `mostra_base_version`, and **Publish** of one language would publish every other. Refused: live translations on save, as on a product, which no draft protects. Strapi 5 keeps drafts per locale, and Payload ties `_status` to locales, for the same reasons (Evidence).
- **T4. The store's locales, and a base language in the config (user, 2026-12-23).** The languages are `store.supported_locales`, set in Medusa's **Settings > Store**. The base language is the config key `localization.defaultLocale`, because Medusa records no default locale. The key is required when a field of a collection or a block is on a `.translatable()` column, and without it the config check stops the start. A host without translatable fields sets nothing. The check runs once the fields are prepared, as only they say whether a column is translatable. Refused: the key always required, which makes every host without translations set it. Refused: the key optional, which lets an editor translate into the base language and gives the base language two streams of versions. Refused: a `locales` list in the config, a second list beside the one storefronts already use.
- **T14. The base language is checked against a copy of Medusa's locales (user, 2026-12-23).** Medusa has two lists. Its catalogue is the `locale` table, which the Translation module's loader seeds on every start from a list it does not export, and to which `createLocales` may add. The store's locales are the part of the catalogue a merchant picks in **Settings > Store**. The plugin keeps a copy of the seeded list, `MEDUSA_LOCALES`, and the config check refuses a `localization.defaultLocale` outside it, so a wrong code stops the start. The copy is compared with Medusa's at every Medusa version bump. The store's locales change without a restart, so the projection reads them on every request (1b). Refused: a syntax check through `Intl.getCanonicalLocales`, which takes codes Medusa has no locale for, such as `en-PL`. Refused: reading the `locale` table in the module's loader, which reaches another module's table past its service. Refused: the Translation module in the module's `dependencies`, a step every host would have to add to its `medusa-config.ts`. Refused: checking the catalogue only when the Admin first reads the projection, which tells nobody at the start. A locale a host adds through `createLocales` cannot be the base language until the copy holds it.
- **T15. The base stream's locale is always `null` (user, 2026-12-23).** A version of the base stream has `locale` `null`, and a version of a language has its code. Medusa does the same: a product's base values carry no locale, and only translations name one. This holds whether the config has translatable fields or not. `localization.defaultLocale` only names the base language in the Admin, so changing it changes no version. Every step that reads or writes versions takes `locale: string | null` as a required input, so the compiler finds a caller that names no stream. Refused: the base stream stored under the code of `localization.defaultLocale`, with the key always required. A migration cannot fill the code into existing versions, as it does not read the config. Changing the key would leave the base versions under the old code, where they read as that language's. And every host would set the key, which T4 refuses.
- **T16. A language's version records the fields its draft changed (user, 2026-12-23).** A version gets `draft_fields`, the names of the fields its draft changed since the draft began, as `<row id>.<field>`. A version that starts a draft takes its own `changed_fields`. Every later draft version takes the `draft_fields` of the version before it with its own `changed_fields` added. A published version takes none, and so does every version of the base stream. **Publish** of a language reads `draft_fields` of the latest version alone. Values stay in `snapshot`: like `changed_fields`, the column holds names only. Refused: the union of the `changed_fields` of the draft's versions at **Publish**. After **Discard changes** the drafts it left behind sit in the history between the published version and the new draft, so nothing tells them apart, and the version limit may have deleted the draft's first versions. Refused: each version naming the version it came from, which a publish follows back to the published version. It reads the whole stream, and the limit breaks the chain the same way. Refused: `changed_fields` made cumulative, which takes from the history what each save changed.
- **T17. A write never erases what Medusa's settings hide (user, 2026-12-23).** Every read of Medusa leaves out a `.translatable()` column its settings do not list, and every column of a model turned off (Evidence, "Settings"). A write builds a record from that read. An update would drop the hidden values, and a delete would remove them. So a language's write is refused, as `NOT_ALLOWED`, when it updates or deletes the record of a row whose model hides a column. The message names the model and its hidden columns, which a merchant shows in **Settings > Translations** first. Medusa's own screen writes back only the active fields and loses the hidden ones (`@medusajs/dashboard` `translations-edit-form.tsx`). Refused: reading the `translation` table past the module's service, which T14 refuses for the `locale` table. Refused: writing over the hidden values, as Medusa's screen does.
- **T18. A translation passes the host's rules (user, 2026-12-23).** A filled translation goes through the field's `serverValidation`, and at **Publish** of the language through its `serverPublishValidation` after it, as a base value does. The model's rules run over the row's base values with the filled translations in their place. An issue at a field the write does not translate belongs to the base values, so it is left out. A host's rule, such as a maximum length, holds in every language, and the root `AGENTS.md` enforces every rule on the server. Refused: the field's value schema alone, which lets a translation past the host's rules.
- **T19. A deleted document takes the translations of every row it had (user, 2026-12-23).** The delete of a document deletes the translations of the rows `deleteCmsDocumentContentStep` reads live before it, of every model. The document built from the config would miss some of them. The cascade deletes the blocks of an area the config no longer has, and those past `maxDepth`, so their translations go too. A block type the config no longer has stays out. The plugin reads no relation the config does not name, so the rows of that type and their translations stay. Its rows stay after a compensation too (`delete-cms-document-content.ts`). A save and a publish of the base list the blocks they removed from the document before and after the write, as they delete only blocks the config reaches. Refused: rows read from the document built from the config, which misses the blocks the config no longer reaches. Refused: a read of the host's tables past the config, which no model of the registry describes.
- **T5. One slug for every language (user, 2026-12-22).** `/slug/:slug` filters the base column before Query applies translations, and a translated slug would need a filter on the JSON of the Translation module. Medusa leaves a product's `handle` untranslated too. Per-language slugs are a later sub-spec, `sub-localized-slugs` (main spec, Implementation Order). They go to a table of the plugin, one row per document and locale, unique per collection and locale. Refused there: a `.translatable()` slug, which no index finds and no constraint keeps unique per locale.
- **T6. Text fields only (user, 2026-12-22).** A field of type `text`, `textarea`, `richtext` or `url` may be translatable. The config check refuses `.translatable()` on a column of any other field, and on a `mostra_` column. A `select`, `combobox` or `media` value is a key the plugin resolves, not text a reader sees, and a `slug` follows T5.
- **T7. Medusa's screen edits live, and Publish wins (user, 2026-12-22).** An edit in **Settings > Translations** is live at once, as the plugin cannot hide the CMS's models there (Evidence). The document page shows it when a language's draft starts. **Publish** of a draft started earlier writes the draft's translations over it, by field (T8). The docs tell editors to translate in the plugin's Admin.
- **T8. Publish writes the fields the draft changed (user, 2026-12-22).** A field of a translation takes the draft's value only when the draft changed it. Every other field keeps its live value, so an edit made in Medusa's screen survives unless the editor changed the same field. The fields the draft changed are the latest version's `draft_fields` (T16). A draft starts with the first version saved after the language's last **Publish**, **Discard changes** or **Unpublish**. That first version compares with the live translations at its save, and every later one with the version before it, as in the base stream. Refused: comparing the draft with the last published version. The draft starts from the live translations, so an edit made in Medusa's screen since that publish would count as the editor's. Refused: the whole translation from the draft, which loses every edit made in Medusa's screen. Refused: a conflict screen at **Publish**, which can come later if conflicts prove common. Refused: no support for Medusa's screen, which leaves the loss in place.
- **T9. A language mode on the document page (user, 2026-12-22).** The document page and the singleton page take a language in their header. In a language, the same form shows that language's values, with its sections, tabs and blocks. Only a field the projection marks `translatable` can be edited, a `richtext` one in place with the field's editor. Every other field shows its base value, read-only, so the page looks the same in every language. The original shows under each translatable field. Every language shares the document's one layout of blocks, because a translation changes a row's text and has no blocks of its own (T1, D3). Adding, removing and moving blocks happen in the base language. Payload and Strapi edit a locale in the same view as the base language (Evidence). Refused: a translations table in a modal, as Medusa's translation screen of a product. It shows a page's blocks as flat rows away from their layout, and its cells cannot hold a rich text editor. Refused: a language popover per field, which is slow for a whole page. Refused: a document per language, as in Strapi, which gives up the shared layout. Refused for now: the language mode in the drawers and section pages of edit mode per section, which a later sub-spec adds.
- **T10. Translations are written only through Medusa's workflows (user, 2026-12-22).** Every create, update and delete of a translation runs `batchTranslationsWorkflow` as a step of the plugin's workflow, through `runAsStep`. Its steps carry their own compensation, and it emits `translation.created`, `translation.updated` and `translation.deleted`, which the Caching Module and a host's subscribers rely on. The plugin checks what Medusa's workflow does not, such as the store's locales, in a `validate-` step before it. Reads use Query or the module's read methods in a step. Refused: calling the module's write methods in a step of the plugin, which would need its own compensation and would emit no event.
- **T11. A translation exists only for a row that exists (user, 2026-12-22).** As with a product in Medusa, a row is translated once it has been created. A new document is translatable after its first save, which creates its rows as a `draft`. A block added to a published document's draft becomes translatable when **Publish** of the base language creates its row. Refused: ids given to blocks at a draft's save, so they could be translated before their rows exist. It would change how versions create rows and guard ids, for no gain to editors.
- **T12. A locale on the document's routes (user, 2026-12-22).** A language stream is read and written through the document's existing routes. A `POST` takes `mostra_locale` in its body. The body of a save also holds the host's columns, and one of them may be named `locale` (root `AGENTS.md`, the `mostra_` prefix). A `GET` takes `locale` in its query, as Medusa takes `?locale=` in the store. Without a locale, a route works on the base stream as today. A route validates either the document's body (D14) or a language's body, picked by the locale, and runs either the document's workflow or the language's. A locale equal to the base language is refused. Refused: routes of their own under `documents/:id/locales/:locale/`, which would repeat the document's routes.
- **T13. Unpublish of a language deletes its live translations (user, 2026-12-22).** It deletes the language's translations of every row of the document through `batchTranslationsWorkflow` (T10), as Medusa deletes a translation. It records a draft version of the language's stream with the translations it deleted, as read just before, edits made in Medusa's screen included. When a draft waits, the fields in its `draft_fields` (T16) take the draft's values over them (user, 2026-12-23). So the version holds what **Publish** of the draft would have written. Neither the editor's draft nor an edit in Medusa's screen is lost. That version names every field it holds in `changed_fields`, as nothing of the language is live any more. The store then answers the original, and the language can be published again from its draft. It does not hide the document from that language's storefront. Hiding a document per language is a later idea (main spec, Implementation Order). Refused: saving empty fields instead, which would leave records that Medusa's statistics count as translations.

## Problem

The plugin serves every document in one language. A storefront in a second language needs a second set of pages, with no link between them. Nothing in the Admin lets an editor translate a page.

## Current State and Evidence

Medusa 2.22.7, as installed:

- **The Translation module is on by default.** `defineConfig` registers it with the other core modules (`@medusajs/utils` `dist/common/define-config.js:221`). The `translation` feature flag no longer exists (`@medusajs/medusa` `dist/feature-flags/` has `backend-hmr`, `caching`, `index-engine`, `view-configurations`). A host registers nothing and turns on nothing.
- **Translatable columns.** `model.text().translatable()` is the only way to mark one, and only a `text` property has it (`@medusajs/utils` `dist/dml/properties/text.js:76-77`). Marking a column changes no table.
- **Storage.** One `translation` row per entity row and locale: `reference_id`, `reference`, `locale_code`, and `translations` as JSON of strings, unique on `(reference_id, locale_code)` (`@medusajs/translation` `dist/models/translation.js`). `reference` is the snake case of the DML entity's name.
- **Settings.** On start, the module creates a `translation_settings` row with every translatable field of each new translatable entity. It never adds a field to an entity that already has a row (`dist/services/translation-module.js:43-69`). Translations of an inactive entity, or of a field outside its row's `fields`, are left out of every read (`dist/services/translation-module.js:70-79`, `dist/utils/filter-translation-fields.js`). So disabling a CMS model in **Settings > Translations** also stops its translations in the store. `getInactiveTranslatableFields()` answers, per entity, the translatable columns its row leaves out, every one of an inactive entity (`dist/services/translation-module.js:80-92`). No read of the module skips the filter. `listTranslations` and `retrieveTranslation` both run it (`dist/services/translation-module.js:102-142`).
- **Reads.** `query.graph(config, { locale })` reads the rows, then calls `applyTranslations` on the result (`@medusajs/query` `dist/query/query.js:103-109`). `applyTranslations` (`@medusajs/utils` `dist/translations/apply-translations.js`):
  - It gathers every `id` at any depth and reads their translations 250 at a time. Blocks under `areas.*` and populated relations are therefore translated with the document.
  - It replaces a value only when the translation has the same `typeof`. A translation of a `null` column is ignored.
  - It keeps the base value when the translation is an empty string, and never touches `id`, timestamps or `metadata`.
  - It reads translations through the cache with the tag `Translation:list:*` (`TRANSLATION_LIST_CACHE_TAG`) and the computed tags.
- **Cache.**
  - `@Cached` wraps the whole of `query.graph` (`@medusajs/query` `dist/query/query.js:258`), so the cache holds the result with its translations applied.
  - The key is computed from the options without `cache` and `initialData`, so `locale` is part of it (`dist/query/cache.js:24-36`). Each language has its own entry, and languages cannot mix in the cache.
  - The Caching Module clears `Translation:list:*` and a translation's own tags on `translation.created`, `translation.updated` and `translation.deleted` (`@medusajs/caching` `dist/utils/strategy.js:36-75`, `dist/utils/parser.js:166`). It clears no tag of the rows translated.
  - Medusa's store product route therefore tags its read with `TRANSLATION_LIST_CACHE_TAG` (`@medusajs/medusa` `dist/api/store/products/route.js:20-32`). A read without the tag keeps an old translation until its TTL.
  - Medusa's translation workflows emit the events (`@medusajs/core-flows` `dist/translation/workflows/*.js`). Events leave only after the workflow ends: [module-events-invalidate-the-cache-only-after-the-workflow](../../lessons/module-events-invalidate-the-cache-only-after-the-workflow.md).
- **Writes.** `batchTranslationsWorkflow` creates, updates by id and deletes translations, and each of its steps has a compensation (`dist/translation/steps/create-translations.js:26-31`, `update-translations.js:68-80`, `delete-translations.js:22-27`). `runAsStep` runs it inside another workflow (`@medusajs/workflows-sdk` `dist/utils/composer/type.d.ts:205`). Medusa's Admin route takes `translations` as a record of strings (`@medusajs/medusa` `dist/api/admin/translations/validators.js`). `validateTranslationsStep` checks locales against `store.supported_locales`, but no workflow of Medusa runs it.
- **Locales.** `store.supported_locales` lists the store's `locale_code` values, with no default among them (`@medusajs/store` `dist/models/locale.js`, `store.js:25`). The module's loader seeds 52 BCP 47 locales into its `locale` table on every start, from `defaultLocales`, which it does not export (`@medusajs/translation` `dist/loaders/defaults.js`, the same 52 in Medusa's `develop` on 2026-12-23). It deletes none, so a locale `createLocales` added stays, and a failure only logs a warning. No migration seeds the table.
- **Request.** `applyLocale` runs on every `/store` route before a route's middlewares (`@medusajs/framework` `dist/http/router.js:122`). It reads `?locale=` or `x-medusa-locale` into `req.locale`, normalized by `normalizeLocale`, and deletes `req.query.locale` (`dist/http/middlewares/apply-locale.js`). The plugin's strict store query schemas therefore never see the key. It does not run on `/admin` routes.
- **Locale codes.** `normalizeLocale` only changes the case of a code's parts, such as `de-de` to `de-DE`, and refuses nothing (`@medusajs/utils` `dist/common/normalize-locale.js:26`). The module stores codes normalized, and `applyTranslations` compares them exactly. The Store module keeps a `supported_locales` code as it was sent (`@medusajs/store` `dist/services/store-module-service.js`), so the plugin spells the store's codes as `normalizeLocale` does before it compares them.
- **No cleanup.** Medusa deletes no translation when it deletes the row a translation belongs to, a product's included: nothing outside the translation module and its routes calls the module.
- **Products.** `title`, `subtitle`, `description` and `material` are translatable, `handle` is not (`@medusajs/product` `dist/models/product.js:24-82`). A product is translated once it exists, whatever its status.

The plugin before this sub-spec, on `develop` when 1a began:

- **No locale anywhere.** No file under `packages/cms/src/api`, `workflows` or `lib` reads `req.locale` or `translatable`.
- **Store reads.** `get-cms-document` and `list-cms-documents` read through `query.graph(graphConfig, cacheOptions)` (`workflows/cms/steps/get-cms-document.ts:254-256`, `list-cms-documents.ts:192-194`), with options from `build-cache-options.ts`. Related documents come in the same call. Media records come from the media provider, not from Query.
- **Rich text.** A `richtext` value is Lexical JSON in a `text` column (D25). `lib/document/read-document/build-read-document.ts:21` parses it after the read, so a translated value is parsed like the base one. A value that is not JSON becomes one paragraph per line (`lib/document/rich-text/parse-rich-text-fields.ts`), so a broken translation shows as text and breaks no read.
- **Introspection.** `lib/model/describe-model.ts:80-122` reads each property's `dataType.name`, `nullable`, `searchable`, unique indexes and choices. `prepare-field.ts:50` copies `searchable` from the column to the field. A `translatable` flag would take the same path, and `GET /admin/cms/collections` passes fields whole (`workflows/cms/steps/list-cms-collections.ts:52-85`).
- **New documents.** The first save of a collection with drafts creates the document's row with `mostra_status` `draft`, the column's default (`lib/collection/columns/collection-columns.ts:22`), its blocks' rows, and version 1 (`workflows/cms/workflows/create-cms-document.ts:44-73, 178-185`). Without drafts it writes `published` (`steps/prepare-cms-write.ts:40-51`).
- **Drafts** (`workflows/cms/workflows/update-cms-document.ts`):
  - A document that was never published keeps its draft in its rows (`:145-223`). A block removed at such a save is soft-deleted at once. **Restore** runs the same save (`restore-cms-document-version.ts`).
  - A published document keeps its draft only in the latest snapshot of `mostra_cms_version` (`:225-273`). Its rows change at **Publish** (`publish-cms-document.ts:117-180`).
  - **Discard changes** moves the `latest` flag and writes no row (`discard-cms-document-draft.ts:34-53`).
  - A collection without drafts records no version.
- **Block ids.**
  - A kept block keeps its id at save and at publish (`lib/document/rows/prepare-block-row.ts:55-63`).
  - A block added to a published document's draft has no id until **Publish** creates its row (`steps/prepare-cms-version-snapshot.ts:100-102`, `prepare-block-row.ts:40-52`, test `integration-tests/http/cms/admin-cms-documents.spec.ts:2269-2340`).
  - **Restore** brings a removed block back as a new row with a new id, because the read skips soft-deleted rows (`restore-cms-document-version.ts:47-70`, `get-cms-document.ts:213-215`).
  - A removed block and a deleted document are soft-deleted (`steps/delete-cms-document-content.ts:86-88`). Deleting a document soft-deletes all its versions (`steps/delete-cms-versions.ts:11-25`).
- **Versions.** `mostra_cms_version` has `collection`, `document_id`, `version`, `snapshot`, `status`, `latest`, `changed_fields`, `change_type`, `restored_from` and `created_by`. Two partial unique indexes allow one latest version per document and one number per document (`modules/cms/models/mostra-cms-version.ts:12-44`). `versions.max` keeps 50 per document (`lib/config/types/config.ts:30-31`). The module's migrations are in `modules/cms/migrations/`. Every step reads and writes versions by `collection` and `document_id` only: `steps/list-cms-versions.ts:54`, used in 34 places of the workflows, `get-cms-version.ts:29` and `update-cms-latest-version.ts:31`.
- **Body size.** The document routes take a body of at most 2 MB (`api/admin/cms/collections/[collection]/documents/[id]/middlewares.ts:23`).
- **Routes of a document** (`api/admin/cms/collections/[collection]/documents/[id]/`): `route.ts`, `publish/`, `unpublish/`, `discard/`, `versions/`, `versions/[version_id]/`, `versions/[version_id]/restore/`, `references/`.
  - The body of a save holds the host's columns at its top level, beside `mostra_base_version` (`route.ts:44`). Publish, discard and restore take `mostra_base_version` (`validators.ts:4-6`).
  - `GET route.ts` answers `{ document, latest_version }`, and has no query schema (`middlewares.ts:14-18`, `workflows/cms/types/admin-document.ts`).
  - The plugin's keys in a document's answer start with `mostra_`, such as `mostra_has_unpublished_changes` and `mostra_published_version`.
- **Admin.** The document page is `admin/routes/cms/[slug]/[collection]/[id]/page.tsx`. Its form edits the latest snapshot over the row (`admin/cms/document-edit-form/document-edit-form.tsx:154-157`). The header with **Save** is `document-edit-header.tsx:36-91`. The side column has `DocumentStatusSection` and `DocumentHistorySection` (`document-edit-form.tsx:349-370`). The list's columns are `admin/cms/document-list-table/columns.tsx`.
- **Words.** The config already uses "translation" for its Admin texts: `translationKey`, `validate-translation.ts` and `admin.translationNs` ([sub-admin-text-translations](./ended/2026-11-20-sub-admin-text-translations.md)). Content translations therefore use "locale" and "localization" in code, as below.
- **Test app.** `packages/cms/medusa-config.ts` registers the Caching Module, so the HTTP tests can prove a cached read in another language.

Established CMSs:

- Payload (the maintainer's analysis in `.ai/specs/references/local/payload-4-beta-7-analysis.md`, section 5.2) takes `localization: { locales, defaultLocale, fallback }` and `localized: true` per field. With drafts on, its `_status` is kept per locale, and publishing one locale keeps the others as they were.
- Strapi 5 keeps a draft and a published version per locale of a document.
- Both edit a locale in the document's own edit view, with a locale switcher, and keep fields that are not localized as they are in every locale.
- **Inference:** a field-level flag, a `defaultLocale`, and a draft per locale are the common shape. Medusa's `.translatable()` is the flag. The list of locales stays Medusa's store setting, so the plugin takes no `locales` key. The fallback stays Medusa's: the base value, with no chain.

## Target Behavior

- `GET /store/cms/...` with `?locale=<code>` or `x-medusa-locale` answers the published translations. They cover the document, its blocks at any depth, and populated relations. A list answers each document translated.
- A field with no translation, or an empty one, answers the base value. There is no chain of fallback languages.
- Without a locale, or with a locale nobody translated, the store answers as today.
- Filters, search, ordering and the slug route work on base values.
- A cached read never answers one language to another. A translation published in the plugin or written in Medusa's screen shows on the next read.
- In the Admin, an editor picks a language on the document page, edits each translatable field in the page's own form with its original under it, and saves a draft of that language. **Publish** in that language makes it live. Other languages and the base language stay as they are.
- The list shows the state of each language of each document.

## Proposed Solution

Medusa does the storing and the applying. The plugin:

1. passes the request's locale to the `query.graph` of its store reads (1a)
2. reads `translatable` from the model and the active translation settings, checks it in the config, and adds it to the projection (1b)
3. keeps a stream of versions per language, with routes and workflows to read, save, publish, unpublish, discard and restore it (1c to 1e)
4. gives the document page a language mode, and the list a languages column (1f, 1g)

### Store read (1a)

- `getPublishedCmsDocumentWorkflow` and `listPublishedCmsDocumentsWorkflow` take `locale?: string`. Their routes pass `req.locale`.
- `get-cms-document` and `list-cms-documents` add `locale` to the options `query.graph` receives, beside `cache`. The options builder moves from `build-cache-options.ts` to `build-document-graph-options.ts`, which returns both, and the tags of a cached read go to `list-document-cache-tags.ts`.
- A cached read in a language also carries `TRANSLATION_LIST_CACHE_TAG`, as Medusa's store product route does. Medusa's translation events then clear it, whoever writes the translation (Evidence, "Cache"). A read without a locale does not carry it, so a product's translation leaves it cached.
- The builder normalizes the locale with Medusa's `normalizeLocale`, as `applyLocale` does, because `applyTranslations` compares codes exactly.
- A host that runs either workflow in its own code passes a locale the same way.
- Nothing else changes: `applyTranslations` reaches blocks and related documents in the same result, and the rich text parse runs after it.

### Translatable fields (1b)

- `describe-model.ts` adds `translatable: boolean` to `ModelColumn`, from `dataType.options.translatable`. `prepare-field.ts` copies it to the field, like `searchable`.
- The config check refuses `.translatable()` on a column whose field type T6 excludes, and on a `mostra_` column.
- `defineConfig` takes `localization?: { defaultLocale: string }` (T4). The config check refuses a code outside the plugin's copy of Medusa's locales (T14), and the config keeps it as `normalizeLocale` spells it. Once the fields are prepared, the check refuses a config with a translatable field and no key (T4).
- `list-cms-collections` reads the active fields of each model through `translationModuleService.getTranslatableFields()` in a step, keyed by the model's reference that `formatTranslationReference` names as Medusa does. A field is `translatable` in the projection only when the model marks it and its settings row lists it. A host that turns Medusa's Translation module off has no translatable field. Medusa does not add a field marked later to an existing settings row. Such a field is not translatable until a merchant adds it in **Settings > Translations**, and the docs say so.
- The projection adds `localization: { defaultLocale, locales }`, with every code of `store.supported_locales` in `locales`, the base language included when the store lists it. So the Admin sees a store that lacks the base language, for the card of "UI/UX". A document can be translated into each locale but the base language. `defaultLocale` is `null` only in a config without translatable fields, which needs no key. The Admin shows no translation control when the store has no locale but the base language.

### A stream of versions per language (1c to 1e)

**The streams.** A version with `locale` `null` belongs to the base stream: the base values and the layout of blocks, as every version today. A version with a `locale`, such as `de-DE`, belongs to that language's stream. Each stream has its own numbers, `latest`, `status`, `changed_fields`, history and `versions.max`. Every step that reads or writes versions names its stream, with `locale` `null` for the base stream. Today's steps name none (Current State, "Versions"). The step that adds the column changes them in the same change, so the base stream never sees a language's versions.

**A language's snapshot.** The translations of that language, keyed by row id:

```json
{
  "tpage_01": { "title": "Sommerangebote" },
  "thero_01": { "heading": "Willkommen" }
}
```

A row is the document or one of its blocks at any depth. A key is a row that exists (T11). `changed_fields` names the changed fields as `<row id>.<field>`, and the history shows them by the field's and the block's labels.

**Reads.** One step, `list-cms-translations`, reads the live translations of a set of rows through Query, entity `translation`, filtered by `reference_id` and `locale_code`. Medusa's own filter leaves out inactive fields (Evidence, "Settings"). The flows below use it. A write merges with what the read answers, so a write that would erase a hidden column is refused (T17). `get-cms-localization` reads the hidden columns per model through `getInactiveTranslatableFields()`, and `validate-cms-hidden-translations` checks the writes against them.

**A language's flow, the same whether the base is published or not:**

1. **The page opens in German, with no German draft.** The read answers the live German translations of the document's rows from `list-cms-translations`. The form starts from what the store serves, edits made in Medusa's screen included (T7).
2. **The editor saves.** The body has `mostra_locale`, `mostra_base_version` and, in `mostra_translations`, the German translations of the document only, keyed by row id. A `validate-` step checks them (see "Checks"). The save checks `mostra_base_version` against the German stream and records a new German draft version. Its `changed_fields` compares with the version before it, or with the live translations when the version starts a draft (T8). Nothing live is written.
3. **Another editor saves Polish or Italian meanwhile.** Their streams are their own, so nobody's `mostra_base_version` goes stale.
4. **Someone edits German in Medusa's screen meanwhile.** The edit is live at once. The draft keeps its own value.
5. **Publish in German.** In this order, inside `publish-cms-document-locale`:
   - `list-cms-translations` reads the live German translations of the rows.
   - A pure function builds the writes, by field (T8). A field named in the latest version's `draft_fields` takes the draft's value, and every other field keeps its live value. An entry of a row that no longer exists is dropped. A translation left with no field is deleted.
   - `batchTranslationsWorkflow.runAsStep` writes the creates, the updates by id and the deletes (T10). Its own compensation undoes them when a later step fails.
   - `delete-cms-cache` clears `Translation:list:*`, which every read in a language carries (1a), so the next read sees them. Medusa's events clear it again after the workflow.
   - A published German version records the translations as written.
6. **The base is not published yet.** Publishing German writes the live translations all the same. The store shows the document, in every published language, once the base is published.

**Other flows of a language:**

- **Unpublish in German** follows T13. `list-cms-translations` reads the live German translations, `batchTranslationsWorkflow` deletes them, and a German draft version keeps what was read, with a waiting draft's fields laid over it. T17 refuses it while a model of the document hides a column.
- **Discard changes in German** moves the German `latest` back to the last published German version, as the base stream does today. Nothing live changes, and the next save starts a new draft (T8).
- **Restore a German version** puts its snapshot into a new German draft. Entries of rows that no longer exist are dropped and reported in the history.

**The base stream's effect on languages:**

- **Every write that soft-deletes rows** deletes their translations in every language, in the same workflow, through `batchTranslationsWorkflow`. These writes are **Publish** of the base, a save of a document never published, **Restore** included, a save in a collection without drafts, and deleting the document. Deleting the document takes the rows read live before the delete, so the blocks the config no longer reaches lose their translations too. A block type the config no longer has keeps its rows and their translations (T19).
- **Publish of the base** creates the rows of blocks added in the draft. They have no translation and become translatable (T11).
- **Restore of the base** brings a removed block back as a new row, as today, with no translation. Translations of its old row stay in older versions of each language, and their restore drops them.
- **Discard changes** and **Unpublish** of the base change no translation.
- **Deleting the document** soft-deletes every version of every stream, as `delete-cms-versions` already does by document.

**A collection without drafts** has no versions, as today. A save in a language writes live, through the same steps as **Publish**, every field its body sends.

**`reference`.** Each translation names the DML entity of its row in snake case, the same value Medusa derives on start. A wrong value would filter every field out (Evidence, "Settings").

**Checks.** A `validate-` step refuses, with one message per field:

- a locale outside `store.supported_locales`, or the base locale, with both codes spelled as `normalizeLocale` spells them
- a row id that is not a row of this document
- a field the projection does not mark translatable
- a value that fails the field's value schema, built as for the base value (D14), such as `validateRichText` for a `richtext` and the link policy for a `url`
- a value the host's rules refuse (T18)
- a translation of a field whose live base value is empty, because Medusa would ignore it

An empty value clears a translation: `null`, left out, `""`, or a `richtext` document without text. Any other value goes to the field's schema, so a `richtext` value that is not a document is refused.

**Routes** (T12), the document's own under `api/admin/cms/collections/[collection]/documents/[id]/`:

| Route                                                               | Without a locale                           | With a locale                                                                                |
| ------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `GET route.ts?locale=`                                              | the document, as today                     | the language's state                                                                         |
| `POST route.ts`                                                     | saves the base                             | saves a draft of the language: `{ mostra_locale, mostra_translations, mostra_base_version }` |
| `POST publish/`                                                     | publishes the base                         | publishes the language                                                                       |
| `POST unpublish/`                                                   | takes the document off the store           | deletes the language's live translations (T13)                                               |
| `POST discard/`                                                     | discards the base draft                    | discards the language's draft                                                                |
| `GET versions/?locale=`                                             | the base stream's history                  | the language's history                                                                       |
| `GET versions/[version_id]/`, `POST versions/[version_id]/restore/` | no parameter: the version names its stream | the same                                                                                     |

Each route picks its schema and its workflow by the locale. **Restore** runs one workflow that reads the version and picks the stream with `when()`.

- **Body.** `publish/`, `unpublish/` and `discard/` take `mostra_locale` beside `mostra_base_version`.
- **Query.** `GET route.ts` gets a query schema with an optional `locale`, and `versions/` adds one to its own.
- **Answer.** A route with a locale answers the language's state, `{ locale, translations, latest_version, published }`:
  - `translations` holds the latest draft, or the live translations when the stream has no draft, keyed by row id.
  - `latest_version` has the shape of the base answer's, `null` for a stream with no version.
  - `published` tells whether the store answers translations of the document in that language, edits made in Medusa's screen included.
  - A version of `versions/` answers its `locale`, `null` for the base stream.
- **Errors.** A body that fails one of the checks above, a locale outside the store and the base locale answer `INVALID_DATA`, as a 400. `versions/` refuses the base locale too, and takes any other code: a language the store no longer lists keeps its history, and a code nobody translated answers an empty one. A stale `mostra_base_version` answers `NOT_ALLOWED`, as a 400, as today, and so does a write T17 refuses. An unknown document answers a 404.

**Not in this sub-spec:** a mark on a translation whose original changed since it was published. A language's version can record the base version it was made against later, without a change to this design.

### Admin (1f, 1g)

The document page gets a **Translations** card and the language mode of T9, and the list a **Languages** column. The detail is under "UI/UX".

### Alternatives considered

- **Medusa's Settings > Translations as the only editor:** refused in T1.
- **One draft with every language, or live translations on save:** refused in T3.
- **Ids given to blocks at a draft's save:** refused in T11.
- **A translations table in a modal, a popover per field, or a document per language:** refused in T9.
- **Routes of their own per language:** refused in T12.
- **A translation table of the plugin's own, or a `_locales` table per model as in Payload:** refused by D3, and it would give up Medusa's Query, cache and **Settings > Translations**.
- **Locales in the config:** refused in T4.
- **A sentinel such as `""` for the base stream's `locale`:** a value that means "no language" in a column of languages. `null` with partial indexes says it plainly.

## Data Model and Persistence

- **The plugin's table.** `mostra_cms_version` gets `locale: model.text().nullable()`. Postgres treats `null` as distinct in a unique index, so each of the two unique indexes splits in two:
  - one latest version: `(collection, document_id)` where `latest AND locale IS NULL`, and `(collection, document_id, locale)` where `latest AND locale IS NOT NULL`
  - one number: `(collection, document_id, version)` where `locale IS NULL`, and `(collection, document_id, locale, version)` where `locale IS NOT NULL`

  Every condition keeps `deleted_at IS NULL`. Existing versions keep `locale` `null`, so they become the base stream with no data change. The user generates the migration in `modules/cms/migrations/`, and the changeset asks a host to run `db:migrate`.

- **`draft_fields`.** `mostra_cms_version` gets `draft_fields: model.array().default([])` (T16). Existing versions take an empty list, which the base stream keeps. A second migration of the user's.
- **The host.** It marks columns `.translatable()`. Whether `db:generate` sees a change is proven in P1a.1 on the test module. Should it see one, the user runs `yarn test:db:generate`.
- **Medusa.** The Translation module's tables come with Medusa.

## Contracts

- **Store:** `?locale=` and `x-medusa-locale` on every `/store/cms/*` route, Medusa's own parameters. The answer's shape does not change.
- **Workflows:** `locale?: string` on `getPublishedCmsDocumentWorkflow` and `listPublishedCmsDocumentsWorkflow`.
- **Config:** `localization?: { defaultLocale: string }`, required once a field is translatable (T4).
- **Projection:** `translatable: boolean` on every field, and `localization` on the projection.
- **Admin routes:** `mostra_locale` in the body of a `POST` and `locale` in the query of a `GET` on the document's routes (T12). Their answers and errors are in "A stream of versions per language", under "Routes". The list answers `mostra_locales` on each document, the state of each language as the card shows it.
- All of it is additive. A host without `.translatable()` columns sees no change but the new keys.
- A contract change updates the `mostrajs/skills` repository and the docs (`packages/cms/AGENTS.md`).

## UI/UX

**Where.** The document page and the singleton page, in 1f. The drawers and section pages of edit mode per section get it in a later sub-spec (T9).

**The Translations card.**

- It is in the side column of the document page, when the collection has a translatable field and the store has a locale besides the base one.
- It lists the store's locales, each with its state:
  - published, when the store answers translations of the document in that language, edits made in Medusa's screen included
  - a draft waiting, when the language's latest version is a draft, shown beside published when both hold
  - no translation, when neither holds
- Each language has **Edit**, which switches the page to that language, and a menu with **Publish**, **Unpublish**, **Discard changes** and its history, with **Restore**.
- A new document gets the card after its first save (T11).
- When the base language is not in `store.supported_locales`, the card says "Add <code> in Settings > Store", with the base language's code. It blocks nothing.

**The language mode.**

- A select of the language is in the page's header, the base language first, then the store's other locales. Its labels are the locales' names. The base language is named after `localization.defaultLocale`, which a config with a translatable field always has (T4).
- In a language, the form keeps its sections, tabs and blocks. A translatable field (T6) shows the language's value and can be edited. Every other field shows its base value, read-only.
- The original shows under each translatable field, read-only, with a copy button. A `richtext` original shows rendered, not as JSON.
- A `richtext` field is edited in place with the field's editor and features. **Copy from original** gives the translation the original's structure, blocks in the text included.
- A translation starts empty, so it never copies the original by accident. An empty translation is allowed, and the store then answers the original.
- A field whose live original is empty is disabled, with the hint "Fill it in the base language first", because Medusa would ignore its translation.
- Blocks cannot be added, removed or moved. A block whose row does not exist yet, added in the base language's draft, is disabled with the hint "Publish the base language to translate this block" (T11).
- The header shows how many translatable fields have a translation, such as "12 of 15", beside **Save draft** and **Publish** of the language. Switching the language with unsaved changes asks first, as each language saves on its own.
- The status and history sections of the side column show the stream of the language picked.
- In a collection without drafts, the header has **Save**, which writes the translations live, and the card has no state or history.

**The list.** A **Languages** column shows the state of each locale, as the card does.

**Texts.** Every new text of the Admin gets English and Polish keys in the same change (`packages/cms/AGENTS.md`).

## Performance and Cache

- `applyTranslations` reads 250 ids per query, one query after another. A list of 50 documents that names an area (D10) can reach a few thousand ids, so several queries. Each is cached under `Translation:list:*`. Measured in P1a.5 on the test app (2026-12-22): a list of 50 posts with three blocks each, a card grid with two cards, an image with text and a second card grid, 300 rows translated. An uncached read took 58 ms without a locale and 82 ms in `de-DE`, and a cached one 22 ms in both, as medians of seven reads. The cost is acceptable for the store.
- `Translation:list:*` is cleared whole by every translation write, products included. That is Medusa's own tag and behavior. Since every read in a language carries it (1a), a product's translation clears those reads too. Reads without a locale keep their entries.
- A save sends one language, so its body is about the size of the base values. A language's snapshot holds only its translations.

## Edge Cases and Failure Scenarios

| Scenario                                                                            | Expected behavior                                                                                           | Verification                                                    |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| A locale the store does not support, or a code nobody translated                    | the base values, as for a product                                                                           | HTTP test P1a.3                                                 |
| A field with a translation and an empty base value                                  | Medusa ignores the translation. The plugin refuses to save it                                               | Medusa source, and step test P1c                                |
| A broken `richtext` translation written in Medusa's screen                          | the read shows it as plain paragraphs and does not fail                                                     | unit test of the parse, and HTTP test P1a.3                     |
| Cached reads in two languages                                                       | each answers its own values                                                                                 | HTTP test P1a.3                                                 |
| A cached read in a language, then a translation written in Medusa's screen          | the next read answers the new value                                                                         | HTTP test P1a.3                                                 |
| A host passes `de-de` to a store workflow                                           | the read answers the `de-DE` translations                                                                   | unit test P1a.2                                                 |
| A cached read, then **Publish** or **Unpublish** of a language                      | the next read answers the new value                                                                         | HTTP test P1d                                                   |
| Two editors save two languages of one document at once                              | both saves pass                                                                                             | workflow test P1c                                               |
| Two editors save the same language at once                                          | the second is refused for a stale `mostra_base_version`                                                     | workflow test P1c                                               |
| A translation saved in Medusa's screen while a draft waits                          | live at once, replaced by **Publish** only in a field the draft changed (T7, T8)                            | workflow test P1d                                               |
| A block added in the base draft                                                     | disabled in the language mode until the base is published                                                   | browser scenario P1f                                            |
| **Publish** of the base removes a block                                             | its translations are deleted in every language, and drafts that name it drop the entry at their **Publish** | workflow test P1d                                               |
| A save of a document never published removes a block                                | its translations are deleted in every language                                                              | HTTP test P1d                                                   |
| **Unpublish** of a language after an edit in Medusa's screen                        | the draft version holds the deleted translations, the edit included                                         | workflow test P1d                                               |
| **Publish** of a language before the base is published                              | the translations are live, and the store shows them once the base is published                              | HTTP test P1d                                                   |
| A field marked `.translatable()` after the first start                              | not translatable in the projection until a merchant adds it in **Settings > Translations**                  | step test P1b                                                   |
| A merchant disables a CMS model in **Settings > Translations**                      | its translations stop in the store, and the projection marks no field                                       | Medusa source, and step test P1b                                |
| A config with a translatable field and no `localization.defaultLocale`              | the start fails with a config error that asks for the base language                                         | unit test P1b                                                   |
| The base language is not one of the store's locales                                 | the card asks to add it in **Settings > Store**, and blocks nothing                                         | browser scenario P1f                                            |
| A locale removed from the store                                                     | its translations stay and the store still answers them. The Admin no longer offers it                       | HTTP test P1d                                                   |
| A write of a language over a model whose column Medusa's settings hide              | refused, naming the model and its hidden columns, and nothing is lost (T17)                                 | step test, and HTTP test P1c                                    |
| The history of the base language asked with `locale`                                | refused, as T12 says                                                                                        | step test, and HTTP test P1c                                    |
| A write of translations fails                                                       | the workflow compensates, and no version is recorded                                                        | workflow test P1d                                               |
| A store whose locale is spelled `de-de`                                             | the projection offers `de-DE`, and a save in `de-DE` passes                                                 | step test P1c                                                   |
| A deleted document with blocks in an area the config no longer has                  | their translations are deleted with the rest (T19)                                                          | step test P1d                                                   |
| A deleted document with blocks of a type the config no longer has                   | their rows and translations stay (T19)                                                                      | not tested, as the test config names every type its models have |
| A draft read back from `jsonb` with the keys of a `richtext` value in another order | **Publish** writes nothing for that field                                                                   | unit test P1d                                                   |

## Risks, Rollout, and Rollback

| Risk / failure scenario                                        | Severity | Affected area | Mitigation                                                                                                 | Residual risk                                                              |
| -------------------------------------------------------------- | -------- | ------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| The split unique indexes let a second latest version through   | high     | 1c            | the migration's indexes are tested by a module integration test that writes two latest versions per stream | none known                                                                 |
| A wrong `reference` makes Medusa filter out every translation  | medium   | 1c            | built from the DML name by one function, with a unit test and the HTTP test that reads it back             | none known                                                                 |
| Translating many documents makes list reads slower             | low      | 1a            | measured in P1a.5                                                                                          | Medusa's batching                                                          |
| Medusa seeds a new locale that the plugin's copy lacks         | low      | 1b            | the copy is compared with Medusa's list at every Medusa version bump (T14)                                 | a host waits for a plugin release to make the new locale its base language |
| Editors use Medusa's screen and lose edits at the next publish | medium   | 1d            | T8, docs, and the editor shows live translations when a draft starts                                       | an edit of a field the draft also changed                                  |
| A restored base block loses its translations                   | low      | 1d            | the history of each language keeps the old entries                                                         | the editor translates the block again                                      |

**Rollout:** one release, 0.0.4, once 1a to 1g are done (T2). A host runs `db:migrate` for the version table, marks columns `.translatable()`, adds locales to the store, and sets `localization.defaultLocale`, which a translatable column requires.

**Rollback:** an earlier version reads every version as the base stream and would list language versions in the history. Before going back, the user deletes the versions with a `locale`, and the migration's `down` restores the indexes. The live translations stay in Medusa's tables and are ignored by an earlier version, which passes no locale.

## Dependencies

- Done: `sub-collections-and-documents` (0.0.1), `sub-versions-and-drafts` (0.0.2), `sub-store-query-flow`.
- `sub-draft-read` (0.0.3, `review`): a preview in a language lays the language's latest draft over the base's. Whichever sub-spec ships second carries that step.
- `sub-autosave` (`review`): an autosave saves the stream of the language being edited.
- `sub-cms-permissions` (`draft`): translating is the collection's `update` action, and publishing a language its `publish` action. No action of its own.
- `sub-entity-bound-collections` (`draft`): no overlap. A product's own fields stay Medusa's.

## Acceptance Criteria

- [x] A store read with `?locale=` or `x-medusa-locale` answers translated document, block and related document values, single and list. (1a)
- [x] Without a locale, every existing store test passes unchanged. (1a)
- [x] Cached reads in two languages never answer each other's values. (1a)
- [x] A translation written in Medusa's screen after a cached read in a language shows on the next read. (1a)
- [x] The projection marks exactly the fields the model and the active settings allow, and the config refuses a field T6 excludes, and a translatable field without a base language. (1b)
- [ ] Each language has its own drafts, history, **Publish**, **Unpublish**, **Discard changes** and **Restore**, and its translations go live only at its **Publish**. (1c to 1e)
- [x] Saves of two languages never refuse each other. (1c)
- [x] A translation the plugin publishes after a cached read shows on the next read. (1d)
- [x] **Publish** of a language writes only the fields its draft changed, and keeps an edit made in Medusa's screen in every other field (T8). (1d)
- [x] **Unpublish** of a language deletes its live translations and keeps them in a draft version (T13). (1d)
- [x] A write that soft-deletes rows deletes their translations in every language. (1d)
- [x] In a collection without drafts, a save in a language writes its translations live. (1c)
- [ ] An editor translates a document and its blocks in the language mode of the document page, and publishes a language from it. (1f)
- [ ] The list shows the state of each language. (1g)
- [ ] The docs cover `.translatable()`, the store's locales, `localization.defaultLocale`, the streams of versions, and Medusa's screen. (the docs PR after 0.0.4)

## Phasing

- **1a - Store reads in the request's language.** Detailed below. Ends with: a host that translates through Medusa's screen gets translated store answers.
- **1b - Translatable fields in the config and the projection.** Needs 1a.
- **1c - A stream of versions per language, read and saved.** Needs 1b, and the user's migrations of the version table.
- **1d - Publish and Unpublish of a language, and the base kept apart from languages.** Needs 1c.
- **1e - Discard changes and Restore of a language.** Needs 1d.
- **1f - The Translations card and the language mode on the document page and the singleton page (T9).** Needs 1e.
- **1g - The languages column.** Needs 1f.

The docs go to a PR from `docs/feat-cms-translations` after the release of 0.0.4, as `SDLC.md` says. They say "Set defaultLocale to the language your products' base values are in". Their example is a store that already has products. Its products' base values are in Polish, so it sets `pl-PL`, and English is a translation. The workflows table of `docs/workflows.md` gets the workflows 1c and 1d export.

## Implementation Plan

### Phase 1a

**Goal:** the store answers in the request's language.

**Prerequisites:** none.

**Exit gate:** `yarn lint`, `yarn typecheck`, `yarn format:check`, `yarn test:unit`, the store HTTP tests and the store workflow tests pass. The user checks a translated read in a linked host.

1. **P1a.1 - Translatable columns in the test module**
   - **Outcome:** the models the store tests read through the `post` collection have `.translatable()` text and `richtext` columns.
   - **Areas:** `packages/cms/integration-tests/modules/test-content/models/`.
   - **Changes:** mark the title of `TestPost`, the title of the `TestCardGrid` block, the title of the `TestCard` block in its nested area, the `richtext` body of the `TestImageText` block, and the name of `TestPostTag`, a related document.
   - **Verification:** the agent asks the user to run `yarn test:db:generate` and reports whether it generates a migration. Existing HTTP tests pass.
   - **Verified:** 2026-12-22, `yarn test:db:generate` generated no migration, and every HTTP test passed.

2. **P1a.2 - The locale in the store reads**
   - **Outcome:** both store workflows take `locale` and pass it to `query.graph`.
   - **Areas:** under `packages/cms/src/`: `workflows/cms/utils/build-cache-options.ts` and its test `utils/__tests__/build-cache-options.unit.spec.ts`, renamed to `build-document-graph-options`, a new `workflows/cms/utils/list-document-cache-tags.ts`, `workflows/cms/steps/get-cms-document.ts`, `workflows/cms/steps/list-cms-documents.ts`, `workflows/cms/workflows/get-published-cms-document.ts`, `workflows/cms/workflows/list-published-cms-documents.ts`, `api/store/cms/[collection]/**/route.ts`.
   - **Changes:** `buildDocumentGraphOptions(collection, { cached, locale })` returns `cache` and the locale, normalized by `normalizeLocale`. `listDocumentCacheTags` adds `TRANSLATION_LIST_CACHE_TAG` to the tags of a cached read with a locale. The steps and workflows take `locale?: string`. The routes pass `req.locale`.
   - **Verification:** unit tests of `buildDocumentGraphOptions` and `listDocumentCacheTags`: the tag only with a locale, and `de-de` returned as `de-DE`. Step tests of both steps assert the options `query.graph` receives. `git status --short` shows both renamed files as `R`.
   - **Verified:** 2026-12-22, `yarn test:unit` passed.

3. **P1a.3 - The store tests in a second language**
   - **Outcome:** proof against the real app.
   - **Areas:** `packages/cms/integration-tests/http/cms/store-cms-documents.spec.ts`.
   - **Changes:** each case writes German translations through `batchTranslationsWorkflow`. A store read applies them whatever the store's locales, so the setup adds none. The cases:
     - a single document by id and by slug, with a block and a nested block
     - a list, and a populated relation
     - `x-medusa-locale` instead of `?locale=`
     - an unknown locale, and an empty translation
     - a broken `richtext` translation
     - a cached read in the base language, then in the locale, then in the base language again, each with its own values
     - a cached read in the locale, then a translation updated through `batchTranslationsWorkflow` outside the plugin, then a read with the new value
   - **Verification:** the agent asks to run the file, with the command, and reports the result.
   - **Verified:** 2026-12-22, the file passed.

4. **P1a.4 - The store workflows in a second language**
   - **Outcome:** proof of the workflows' new input, which a host may call in its own code.
   - **Areas:** `packages/cms/integration-tests/http/cms/workflows/read-published-cms-documents.spec.ts`.
   - **Changes:** cases that run `getPublishedCmsDocumentWorkflow` and `listPublishedCmsDocumentsWorkflow` with `locale`, in the normalized spelling and in another one, and without it.
   - **Verification:** the agent asks to run the file, with the command, and reports the result.
   - **Verified:** 2026-12-22, the file passed.

5. **P1a.5 - The cost of a translated list**
   - **Outcome:** the time of a list of 50 documents with an area, with and without a locale, recorded in this spec.
   - **Areas:** a one-off script in the session's scratchpad.
   - **Changes:** none in the repository.
   - **Verification:** the numbers in "Performance and Cache".
   - **Verified:** 2026-12-22, recorded there.

### Phase 1b

**Goal:** the projection marks the fields an editor may translate, and names the store's languages.

**Prerequisites:** 1a.

**Exit gate:** `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check`, `yarn test:unit`, and `admin-cms-collections.spec.ts` pass.

1. **P1b.1 - `translatable` on a column and a field**
   - **Outcome:** a model's description and the projection's fields say whether a column is translatable.
   - **Areas:** under `packages/cms/src/`: `lib/model/describe-model.ts`, `lib/model/admin-shared/types/model-description.ts`, `lib/field/definition/prepare-field.ts`, `lib/field/admin-shared/types/field.ts`.
   - **Changes:** `ModelColumn` gets `translatable`, from `dataType.options.translatable`, and `false` for a foreign key or an ids key. `prepare-field.ts` copies it to the field, like `searchable`.
   - **Verification:** unit tests of `describeModel` and of `prepareRegistry`, which builds the fields.
   - **Verified:** 2026-12-23, `yarn test:unit` passed.

2. **P1b.2 - The config check**
   - **Outcome:** a config that breaks T4 or T6 fails at start, at the first problem, as every config check does.
   - **Areas:** `lib/field/definition/validate-field-column.ts` with a new `lib/field/constants/translatable-field-types.ts`, `lib/model/validate-column-names.ts`, a new `lib/registry/definition/prepare-default-locale.ts` and its `validate-default-locale.ts`, called from `prepare-config-context.ts`, a new `lib/registry/definition/validate-translatable-fields.ts`, called from `prepare-registry.ts`, `lib/config/types/config.ts`, the registry's types, and the test config `integration-tests/modules/test-content/cms-config.ts`.
   - **Changes:**
     - `validateFieldColumn` refuses a translatable column under a field type other than `text`, `textarea`, `richtext` and `url`.
     - `validateColumnNames` refuses a known `mostra_` column marked `.translatable()`.
     - `prepareDefaultLocale` refuses a code outside `MEDUSA_LOCALES`, a new `lib/registry/constants/medusa-locales.ts` (T14), and returns it as `normalizeLocale` spells it. The registry keeps it, `null` without the key.
     - `validateTranslatableFields` refuses a config with a translatable field of a collection or a block and no `localization.defaultLocale` (T4). `prepareRegistry` runs it after `prepareBlock` and `prepareCollection`, as `prepareConfigContext` runs before the fields are prepared.
     - The test config gets `localization: { defaultLocale: "en-US" }`, as its post, tags and blocks have translatable columns.
   - **Verification:** unit tests in `validate-column-names.unit.spec.ts`, `prepare-registry.unit.spec.ts` and a new `prepare-default-locale.unit.spec.ts`. The registry's cases of T4: no key in a config without translatable fields gives `null`, and a translatable field of a collection, or of a block alone, without the key is refused.
   - **Verified:** 2026-12-23, `yarn test:unit` passed. The registry's test of a block's slug moved to the card's `block_type`, as the card grid's title is translatable since P1a.1 and a slug never is.

3. **P1b.3 - Medusa's settings and the store's locales in the projection**
   - **Outcome:** `GET /admin/cms/collections` marks a field translatable only when Medusa's settings list it, and answers `localization`.
   - **Areas:** a new step `workflows/cms/steps/get-cms-localization.ts`, a new pure function `workflows/cms/utils/prepare-translatable-fields.ts`, a new `lib/model/format-translation-reference.ts`, `workflows/cms/steps/list-cms-collections.ts`, `workflows/cms/workflows/list-cms-collections.ts`, the projection's types in `workflows/cms/types/localization.ts` and `admin/hooks/api/collections/collections.ts`.
   - **Changes:**
     - The step reads the registry's base language, `getTranslatableFields()` of the Translation module and the store's `supported_locales` through Query. It runs in the workflow's `parallelize` with the routes and the media provider.
     - `listCmsCollectionsStep` takes the settings as input and runs after them, as only the registry names each model. There, the function marks a field translatable when its column is and the settings of its model list it.
     - The answer adds `localization: { defaultLocale, locales }`, as "Translatable fields (1b)" describes.
   - **Verification:** a step test of `get-cms-localization` and a unit test of the function. Cases in `integration-tests/http/cms/admin-cms-collections.spec.ts`, which the agent asks to run:
     - a marked field is translatable
     - a field the settings leave out is not, as for a field marked after the first start
     - a model turned off in **Settings > Translations** has no translatable field
     - a store with no other locale answers empty `locales`
     - the projection answers `defaultLocale: "en-US"` from the test config, and `locales` without it
   - **Verified:** 2026-12-23, `yarn test:unit` and `admin-cms-collections.spec.ts` passed.

### Phase 1c

**Goal:** each language of a document has its own stream of versions, read and saved through the document's routes.

**Prerequisites:** 1b, and the user's migrations of the version table in P1c.1 and P1c.3.

**Exit gate:** `yarn lint`, `yarn typecheck`, `yarn format:check`, `yarn test:unit`, the module test of the versions, and the HTTP and workflow tests of the steps pass. The user reads a document in German through `GET ?locale=de-DE`, saves a German draft, and sees it in the German history, while the base stream behaves as before.

1. **P1c.1 - A stream per version**
   - **Outcome:** every version belongs to a stream, and every step that reads or writes versions names it. The base stream behaves as today.
   - **Areas:** under `packages/cms/src/`: `modules/cms/models/mostra-cms-version.ts`, `modules/cms/service.ts`, the steps `list-cms-versions.ts`, `create-cms-version.ts`, `update-cms-latest-version.ts` and `get-cms-version.ts`, the workflow `create-cms-document-version.ts`, and every workflow that calls them: `get-cms-document`, `create-cms-document`, `update-cms-document`, `publish-cms-document`, `unpublish-cms-document`, `discard-cms-document-draft`, `validate-cms-document`, `list-cms-documents`, `list-cms-document-versions`, `get-cms-document-version`, `restore-cms-document-version` and `delete-cms-document`.
   - **Changes:**
     - The model gets `locale: model.text().nullable()`, and its two unique indexes split by `locale IS NULL` and `locale IS NOT NULL`, as "Data Model and Persistence" describes. The base stream's indexes take new names, `IDX_mostra_cms_version_latest_base` and `IDX_mostra_cms_version_number_base`, because `db:generate` misses a changed `WHERE` of an index that keeps its name ([lesson](../../lessons/db-generate-misses-a-changed-where-of-a-partial-index.md)). The user generates the migration in `modules/cms/migrations/`, and it drops the two old indexes.
     - `createCmsVersion_` takes `latest` from the version of the same stream, and numbers the new one after the highest number of that stream.
     - `listCmsVersionsStep` takes `locale: string | null`, required, so the compiler finds every caller (T15). `delete-cms-document` reads every stream with `every_locale: true` instead, the other member of one union type.
     - `createCmsVersionStep`, `updateCmsLatestVersionStep` and `createCmsDocumentVersionWorkflow` take `locale: string | null`. The prune reads and limits the stream of the new version.
     - `getCmsVersionStep` still reads by id, and its record answers `locale`.
     - Every existing caller passes `locale: null`.
   - **Verification:** step tests of the four steps assert `locale` in their filters and writes. `create-cms-version.integration.spec.ts` gets cases: a latest version in each of two streams, numbers counted per stream, and a second latest version in one stream refused by the index. Every existing HTTP and workflow test passes. The agent asks to run them.
   - **Verified:** 2026-12-23, `yarn test:unit`, `create-cms-version.integration.spec.ts` and the whole `yarn test:integration:http` passed.

2. **P1c.2 - Reading a language**
   - **Outcome:** `GET documents/:id?locale=de-DE` answers the language's state, and `GET versions/?locale=de-DE` its history.
   - **Areas:** under `packages/cms/src/`: new steps `workflows/cms/steps/prepare-cms-document-rows.ts`, `list-cms-translations.ts` and `validate-cms-locale.ts`, new pure functions `lib/document/translations/list-row-references.ts`, `workflows/cms/utils/list-translatable-fields.ts` and `workflows/cms/utils/build-admin-document-locale.ts`, a new workflow `workflows/cms/workflows/get-cms-document-locale.ts`, `list-cms-document-versions.ts`, and under `api/admin/cms/collections/[collection]/documents/[id]/`: `route.ts`, `middlewares.ts`, `validators.ts` and `versions/route.ts`.
   - **Changes:**
     - `listRowReferences` lists the rows of a read document: the document and its blocks at any depth, each with its id and its `reference`, named by `formatTranslationReference`. `prepareCmsDocumentRowsStep` runs it, as only a step reaches the registry that names each block type's model.
     - `listCmsTranslationsStep` reads the live translations of a set of rows in one locale through Query, entity `translation`, filtered by `reference_id` and `locale_code`. It answers them keyed by row id.
     - `validateCmsLocaleStep` refuses, as `INVALID_DATA`, a locale outside `store.supported_locales`, the base locale, and any locale in a collection with no translatable field, which covers a host that turned the Translation module off. It reads `getCmsLocalizationStep`'s output, and compares codes as `normalizeLocale` spells them. `listTranslatableFields` lists the translatable fields per model reference, for the collection and every block type it reaches, which P1c.3's check reuses.
     - `getCmsDocumentLocaleWorkflow` runs `getCmsCollectionStep`, `getCmsDocumentStep` and `getCmsLocalizationStep` in one `parallelize`, then `validateCmsLocaleStep`, `prepareCmsDocumentRowsStep` and `listCmsTranslationsStep`, then the language's latest version in a `when()` of its own, with drafts. It answers `{ locale, translations, latest_version, published }`, as "Routes" describes. `published` is true when a row has a live translation.
     - `GET route.ts` gets a query schema with an optional `locale`, and runs the language's workflow when it has one. `versions/` adds `locale` to its query. `listCmsDocumentVersionsWorkflow` refuses the base locale with `validateCmsVersionLocaleStep`, and passes any other to `listCmsVersionsStep`.
   - **Verification:** unit tests of `listRowReferences` and of the answer's builder, and step tests of both steps. A workflow test in `integration-tests/http/cms/workflows/document-locales.spec.ts`. Cases in a new `integration-tests/http/cms/admin-cms-document-locales.spec.ts`, which the agent asks to run:
     - with no draft, the answer holds the live translations, one written through `batchTranslationsWorkflow` as Medusa's screen does included
     - a locale outside the store and the base locale answer a 400
     - an unknown document answers a 404
     - the history of a language with no version is empty, and the base history leaves out a language's versions
     - the history of the base locale answers a 400
   - **Verified:** 2026-12-23, `yarn test:unit` and the whole `yarn test:integration:http` passed.

3. **P1c.3 - The fields of a draft**
   - **Outcome:** a version has `draft_fields`, empty in the base stream (T16).
   - **Areas:** under `packages/cms/src/`: `modules/cms/models/mostra-cms-version.ts`, `modules/cms/service.ts`, `workflows/cms/types/version-record.ts` and the step `list-cms-versions.ts`.
   - **Changes:** the model gets `draft_fields: model.array().default([])`, and the user generates the migration in `modules/cms/migrations/`. `CreateCmsVersionInput` takes `draft_fields?: string[]`, the version's record answers it, and `listCmsVersionsStep` reads it.
   - **Verification:** the module test of the versions asserts an empty `draft_fields` on a base version.
   - **Verified:** 2026-12-23, `yarn test:unit` and `create-cms-version.integration.spec.ts` passed.

4. **P1c.4 - Saving a language**
   - **Outcome:** `POST documents/:id` with `mostra_locale` records a draft version of the language in a collection with drafts, and writes the translations live in a collection without.
   - **Areas:** under `packages/cms/src/`: a new middleware `verifyTranslationBody` in the document's `middlewares.ts`, new pure functions in `lib/document/translations/` for the draft's translations, the changed fields, the draft's fields and the writes, the step `list-cms-translations.ts`, new steps `validate-cms-translations.ts`, `prepare-cms-translations.ts` and `prepare-cms-translation-batch.ts`, new utils `build-translation-snapshot.ts`, `find-draft-snapshot.ts` and `list-draft-fields.ts`, the workflow `create-cms-document-version.ts`, a new workflow `update-cms-document-locale.ts`, and `route.ts` and `middlewares.ts` of the document.
   - **Changes:**
     - `verifyDocumentBody` lets a body with `mostra_locale` through to `verifyTranslationBody`, which checks its shape: `mostra_locale`, `mostra_translations` keyed by row id and then by field, and `mostra_base_version`.
     - `listCmsTranslationsStep` answers each translation's `id` beside its values, as `batchTranslationsWorkflow` updates and deletes by id.
     - `prepareCmsTranslationsStep` lays the body's entries over the start of the draft by row and by field: the latest version's snapshot, or the live translations when the stream has no version or its latest is published. A row or a field left out stays as it was, as in a save of the base. The read of P1c.2 runs it too, without a body, so both answer the same normalized translations.
     - `validateCmsTranslationsStep` refuses, with one message per field, the cases "Checks" lists: a row id that is not a row of the document, a field the projection does not mark translatable, a value that fails the field's value schema or the host's rules of a save (T18), and a translation of a field whose live base value is empty.
     - A `richtext` translation is a document in a body, an answer and a snapshot, and text in the Translation module, as Medusa stores a translation as text. A value is turned into text when it is written and back when it is read.
     - With drafts, the workflow checks `mostra_base_version` against the language's stream with `validateCmsBaseVersionStep`, and records the version through `createCmsDocumentVersionWorkflow` with the locale. Its `previous` is the latest snapshot, or the live translations when the version starts a draft (T8). The version workflow runs `prepareCmsVersionSnapshotStep` in the base stream only. A language's version stores its translations as they come, already normalized, and `buildTranslationSnapshot` names its changed fields as `<row id>.<field>`. The workflow takes the `draft_fields` of the version the new one continues, and gives the new one its own `changed_fields` added to them (T16).
     - Without drafts, `prepareCmsTranslationBatchStep` builds the batch of the fields the body sends over the live translations, and `writeCmsTranslationsWorkflow` runs it: `validateCmsHiddenTranslationsStep` refuses it when it would erase a hidden column (T17), `batchTranslationsWorkflow.runAsStep` writes it (T10), and `deleteCmsCacheStep` clears `Translation:list:*`. A translation left with no field is deleted. No version is recorded.
     - The workflow answers the language's state, as the read of P1c.2 does.
   - **Verification:** unit tests of the pure functions, and step tests of the three steps. Workflow cases: saves of two languages at once both pass, a second save from the same version of one language is refused, the first version of a draft compares with the live translations, and a save without drafts writes live. HTTP cases: a save answers the new state, each check answers a 400, a value the host's rule refuses included, and a stale `mostra_base_version` answers a 400.
   - **Verified:** 2026-12-23, `yarn test:unit` and the whole `yarn test:integration:http` passed.

### Phase 1d

**Goal:** a language's draft goes live and comes off the store again, and a write of the base removes the translations of the rows it removes.

**Prerequisites:** 1c.

**Exit gate:** the gate of 1c, and its HTTP and workflow tests. The user publishes a German draft through the API, the store answers the document in German, and **Unpublish** of German takes the translations off the store while the draft stays. A block the base removes takes its translations with it, and a language's version cannot be restored as the base. 1e is left with **Discard changes** and **Restore** of a language (user, 2026-12-23).

**Publish** and **Unpublish** of a language refuse a collection without drafts, as **Publish** and **Unpublish** of the base do: a save there writes live, and clearing a field removes its translation (user, 2026-12-23).

1. **P1d.1 - Publish of a language**
   - **Outcome:** `POST documents/:id/publish` with `mostra_locale` writes the language's draft to the Translation module by field (T8) and records a published version.
   - **Areas:** under `packages/cms/src/`: `validators.ts`, `middlewares.ts` and `publish/route.ts` of the document, a new pure function `lib/document/translations/pick-draft-changes.ts`, new steps `workflows/cms/steps/prepare-cms-draft-changes.ts` and `validate-cms-locale-publish.ts`, and a new workflow `workflows/cms/workflows/publish-cms-document-locale.ts`.
   - **Changes:**
     - `publish/` and `unpublish/` take `AdminCmsDocumentStreamAction`: `mostra_base_version` and an optional `mostra_locale`. The route runs the language's workflow when the body has a locale.
     - `validateCmsLocalePublishStep` refuses a language whose latest version is not a draft, as `NOT_ALLOWED`.
     - `prepareCmsDraftChangesStep` runs `pickDraftChanges`, which picks from the latest snapshot the fields its `draft_fields` name, a field the snapshot no longer holds as empty, so its live translation is cleared. A row that is no longer the document's and a field that can no longer be translated are left out, as **Publish** of the base leaves out a field the config no longer has, so neither blocks the publish.
     - The workflow runs `validateCmsDraftsStep`, reads the document, the localization and the language's latest version, then `validateCmsLocaleStep`, `validateCmsBaseVersionStep` and `validateCmsLocalePublishStep`. It checks the writes again with `validateCmsTranslationsStep`, the host's rules of a publish included (T18), as a field's schema or an original may have changed since the save (user, 2026-12-23). It builds them over the live translations with `prepareCmsTranslationBatchStep`. `writeCmsTranslationsWorkflow` refuses them with `validateCmsHiddenTranslationsStep` when they would erase a hidden column (T17), writes them through `batchTranslationsWorkflow`, and clears `Translation:list:*`. It reads the translations back, and records them as a published version, a `publish`, with no `draft_fields`.
   - **Verification:** unit tests of `pickDraftChanges` and a step test of `validateCmsLocalePublishStep`. Workflow cases: a field the draft did not change keeps an edit made in Medusa's screen, a later save starts a new draft, and a failed write of the translations records no version. HTTP cases: a publish answers the language as published, the store answers it in German, a cached read answers the published value, a language published before the base shows once the base is published, a language with no draft and a stale `mostra_base_version` answer a 400, and a collection without drafts answers a 400.
   - **Verified:** 2026-12-23, `yarn test:unit` and the whole `yarn test:integration:http` passed.

2. **P1d.2 - Unpublish of a language**
   - **Outcome:** `POST documents/:id/unpublish` with `mostra_locale` deletes the language's live translations and records a draft version that keeps them, with a waiting draft's fields laid over them (T13).
   - **Areas:** under `packages/cms/src/`: `unpublish/route.ts`, a new pure function `lib/document/translations/has-live-translation.ts`, a new step `workflows/cms/steps/validate-cms-locale-unpublish.ts`, and a new workflow `workflows/cms/workflows/unpublish-cms-document-locale.ts`.
   - **Changes:**
     - `hasLiveTranslation` tells whether the store answers a translation of a row in the language. The read's `published` uses it, and `validateCmsLocaleUnpublishStep` refuses a language with none, as `NOT_ALLOWED`.
     - The workflow checks `mostra_base_version` against the language's stream, as **Unpublish** records a version. A colleague may have saved a draft meanwhile (user, 2026-12-23).
     - `prepareCmsTranslationsStep` builds the version from the live translations, with the changes `prepareCmsDraftChangesStep` picks from a waiting draft laid over them. `writeCmsTranslationsWorkflow` runs the deletes: `validateCmsHiddenTranslationsStep` refuses them when a model hides a column (T17), `batchTranslationsWorkflow` deletes every live translation of the rows, and `Translation:list:*` is cleared. The version is a draft, an `unpublish`, compared with nothing live, so its `changed_fields` and `draft_fields` name every field it holds.
   - **Verification:** unit tests of `hasLiveTranslation` and a step test of `validateCmsLocaleUnpublishStep`. Workflow cases: a waiting draft's field wins over the live one and an untouched field keeps the live value, and the next **Publish** writes them back. HTTP cases: an unpublish answers the language as not published, the store answers the base values after a cached read, a language with nothing live answers a 400, and an unpublish over a model turned off answers a 400 and deletes nothing.
   - **Verified:** 2026-12-23, `yarn test:unit` and the whole `yarn test:integration:http` passed.

3. **P1d.3 - The base kept apart from languages**
   - **Outcome:** a write of the base that removes rows deletes their translations in every language, and **Restore** refuses a language's version.
   - **Areas:** under `packages/cms/src/`: a new pure function `lib/document/translations/list-removed-row-ids.ts`, new steps `workflows/cms/steps/prepare-cms-removed-rows.ts`, `list-cms-translation-ids.ts` and `validate-cms-restore.ts`, a new workflow `workflows/cms/workflows/delete-cms-row-translations.ts`, and the workflows `update-cms-document`, `publish-cms-document`, `delete-cms-document` and `restore-cms-document-version`.
   - **Changes:**
     - `listRemovedRowIds` lists the blocks at any depth a save or a publish removed: those of the document before the write that it no longer has after it. A block's cascade removes the blocks under it, which the write's delete calls do not name, so the rows are compared and not read from the calls.
     - `deleteCmsRowTranslationsWorkflow` takes the ids of the removed rows. A save and a publish list them with `prepareCmsRemovedRowsStep`, which runs `listRemovedRowIds`. The delete of a document takes them from `deleteCmsDocumentContentStep`, which returns the ids of every row it read live before the delete (T19). `listCmsTranslationIdsStep` reads the ids of their translations in every language through Query. Without Medusa's Translation module it reads nothing, so a host that turned it off sees no change. A `when()` with translations deletes them through `batchTranslationsWorkflow` (T10) and clears `Translation:list:*`.
     - The save of a draft or of a collection without drafts, **Publish** of the base and the delete of a document run it after their writes. **Restore** of the base runs the save, so it is covered.
     - `validateCmsRestoreStep` refuses a version with a locale, as `NOT_ALLOWED`, until 1e restores a language. Without it the base would save a language's translations as its own fields.
     - `src/workflows/index.ts` exports the workflows and steps of 1c and 1d, with `AdminDocumentLocale`, as `./workflows` exports every workflow the routes run. The workflows table of `docs/workflows.md` gets them in the docs PR.
   - **Verification:** unit tests of `listRemovedRowIds`, and step tests of the three steps and of `deleteCmsDocumentContentStep`'s answer. HTTP cases: a block removed at **Publish** loses its translations and its kept siblings keep theirs, a deleted document loses the translations of every row, a save in a collection without drafts that removes a block deletes its translations, and so does a save of a document never published. A restore of a German version answers a 400, and a language the store no longer lists keeps its translations in the store.
   - **Verified:** 2026-12-23, `yarn test:unit` and the whole `yarn test:integration:http` passed.

### Phase 1e

**Goal:** **Discard changes** and **Restore** of a language.

Each of 1e, 1f and 1g gets its steps when it is next.

## Short Tracker

- `done` - Phases 1a, 1b, 1c and 1d
- `pending` - 1e: Discard changes and Restore of a language, steps written next
- `pending` - 1f and 1g: steps written when each is next

## Short Changelog

- 2026-12-22 - Rewritten against Medusa 2.22.7: the module is on by default, and the cache keeps languages apart. Translations are the next work (user).
- 2026-12-22 - T2 to T10 decided: one release, the store's locales, one slug, text fields only, Publish over Medusa's screen by field, a language mode on the document page, and writes through Medusa's workflows (user).
- 2026-12-22 - T3 changed to a stream of versions per language, and T11 decided: a translation exists only for a row that exists (user).
- 2026-12-22 - T9 changed to a translations table in a modal as the first version. T12 and T13 decided: a `locale` parameter on the document's routes, and Unpublish of a language deletes its live translations (user).
- 2026-12-22 - T8 compares by `changed_fields` from the start of a draft, T12 names `mostra_locale`, `mostra_translations` and `mostra_base_version` in a body, and T13 keeps the translations it deleted (user).
- 2026-12-22 - T9 changed to a language mode on the document page, in place of the translations table (user).
- 2026-12-23 - T14 decided: the config checks the base language against a copy of Medusa's locales (user).
- 2026-12-23 - T4 changed: `localization.defaultLocale` is required once a field is translatable (user).
- 2026-12-23 - T15 decided: the base stream's locale is always `null`, and a language's stream has its code (user).
- 2026-12-23 - T16 decided: a language's version records the fields its draft changed, and a save without drafts writes live in group 1 (user).
- 2026-12-23 - T13 keeps a waiting draft: Unpublish of a language lays the draft's fields over the translations it deleted (user).
- 2026-12-23 - Group 2 decided: Publish and Unpublish of a language refuse a collection without drafts, Publish checks its writes again, and Unpublish checks `mostra_base_version` (user).
- 2026-12-23 - Group 2 takes the deletion of a removed row's translations and a guard on Restore of a language's version. Group 3 keeps Discard changes and Restore of a language (user).
- 2026-12-23 - T17 and T18 decided from the review of groups 1 and 2: a write never erases what Medusa's settings hide, and a translation passes the host's rules. The projection answers every store locale, and the history refuses the base locale (user).
- 2026-12-23 - 1c split into the sub-phases 1c, 1d and 1e, the Admin moved to 1f and 1g, and the docs moved to a PR after the release. T19 decided: a deleted document takes the translations of every row it had (user).
- 2026-12-23 - The batch of `batchTranslationsWorkflow` is `TranslationBatch`, built by `prepareCmsTranslationBatchStep`, and a draft's changed fields are picked by `prepareCmsDraftChangesStep`, from the review's N1 (user).
- 2026-12-23 - From the review's translations group: `writeCmsTranslationsWorkflow` checks, writes and clears the cache for the live writes of a language, `findCmsLatestVersionStep` reads a stream's latest version, `listCmsTranslationIdsStep` replaces `listCmsRowTranslationsStep`, and a variable or a field holding a `TranslationBatch` is `translationBatch` (user).
- 2026-12-24 - From the review of names: `clearCmsCacheStep` is `deleteCmsCacheStep`, and the translations steps take `submitted_translations` and answer `start_translations` (user).
