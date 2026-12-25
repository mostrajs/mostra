---
"@mostrajs/cms": minor
---

Content can be translated: the Store API answers a document in the request's locale, and the Admin API reads, saves, publishes and unpublishes a document in each language, with drafts and versions of its own.

**Behaviour changes - read before upgrading**
- Run `npx medusa db:migrate`. The plugin's version table gets the columns `locale` and `draft_fields`, and its unique indexes split between the base language and the other languages.
- The values of a closed set are TypeScript enums, exported from `@mostrajs/cms`. Where your code wrote a string, it takes the enum's member. The values sent and stored stay the same strings. In the config, a field's `type` is a `FieldType`, a layout node's `type` a `LayoutNodeType`, an action's `type` an `ActionType`, and `edit`, `validationScope`, `position` and `stores` take `EditMode`, `ValidationScopeMode`, `ColumnPosition` and `MediaReference`.

  ```ts
  import {
    ActionType,
    ColumnPosition,
    DocumentStatus,
    DocumentUpdateAction,
    EditMode,
    FieldType,
    LayoutNodeType,
    MediaReference,
    ValidationScopeMode,
  } from "@mostrajs/cms"

  // the config
  title: { type: FieldType.TEXT, label: "Title" }
  cover: { type: FieldType.MEDIA, label: "Cover", stores: MediaReference.ID }
  validationScope: ValidationScopeMode.DOCUMENT
  admin: { edit: EditMode.DRAWER, actions: [{ type: ActionType.CREATE }] }
  { key: "seo", fields: ["seo_title"], position: ColumnPosition.SIDE }
  { key: "content", fields: [{ type: LayoutNodeType.TABS, tabs: [/* ... */] }] }

  // a media provider
  static stores: MediaReference[] = [MediaReference.ID]

  // a subscriber of cms.document.updated
  if (data.action === DocumentUpdateAction.PUBLISH) { /* ... */ }

  // a write to a model built on collectionColumns()
  await contentModule.createContentPages({ title, mostra_status: DocumentStatus.PUBLISHED })
  ```

  A field component compares `required` with `FieldRequired.ALWAYS` or `FieldRequired.PUBLISH`, from `@mostrajs/cms/admin-extensions`, and a field's `kind` with a member of `FieldType`.
- `DocumentStatus` moves from `@mostrajs/cms/workflows` to `@mostrajs/cms`.
- The input type of every workflow in `@mostrajs/cms/workflows` ends in `WorkflowInput`: `UpdateCmsDocumentInput` is `UpdateCmsDocumentWorkflowInput`, and so are the input types of the create, delete, discard, publish, unpublish, restore, version and published read workflows.
- Three more types of `@mostrajs/cms/workflows` are renamed: `CmsVersionSnapshot` is `PrepareCmsVersionSnapshotOutput`, `Reference` is `DocumentReference`, and `CollectionOptions` is `CollectionFlags`.
- `validateCmsDocumentStep` requires `mode`, `DocumentSchemaMode.SHAPE` or `DocumentSchemaMode.PUBLISH` from `@mostrajs/cms/workflows`, as it no longer picks one. `validateCmsTranslationsStep` takes its `mode` from the same enum.
- A `Field`, as a `ClientCollection` holds it, gives a slug's `transformSource` as `TransformSource.DEFAULT` or `TransformSource.CUSTOM`, from `@mostrajs/cms`. `validateCmsSingletonStep` takes `operation` as `SingletonOperation.CREATE` or `SingletonOperation.DELETE`, from `@mostrajs/cms/workflows`.
- These public names are renamed. Where your code uses one, write the new name:
  - A field component of `@mostrajs/cms/admin-extensions` reads each field's config from `fieldConfigs`, which was `fields`, in `FieldComponentProps`.
  - `ClientCollection`, and the collections of `GET /admin/cms/collections`, answer `uniqueColumns`, which was `unique`, and `inStore`, which was `store`.
  - A field of a `ClientCollection` has `multiline: boolean`, which was `input: "textarea"`, and `transformSource`, which was `transform`.
  - `RelatedDocuments` of `@mostrajs/cms/workflows` is `LiveRelatedIds`.
  - `RichTextHeading` is `RichTextHeadingLevel`, and the `missingMessage` of a `RichTextFeatureDefinition` is `notAllowedMessage`.
  - `clearCmsCacheStep` is `deleteCmsCacheStep`, with the step id `delete-cms-cache` and the input type `DeleteCmsCacheInput`.
  - `checkCmsTakenValueWorkflow` is `validateCmsTakenValueWorkflow`, with the workflow id `validate-cms-taken-value`, the input type `ValidateCmsTakenValueWorkflowInput` and the output type `ValidateCmsTakenValueOutput`, which was `CheckCmsTakenValueOutput`.
  - `PreparedDocument`, the output of `prepareCmsDocumentInputStep` and the input of `prepareCmsWriteStep`, holds the document's columns in `field_values`, which was `values`.
  - The step inputs `latest` and `published`, which hold a version, are `latest_version` and `published_version`: `latest` in `validateCmsBaseVersionStep`, `validateCmsPublishStep`, `validateCmsLocalePublishStep`, `validateCmsDiscardStep` and `prepareCmsDraftChangesStep`, `published` in `validateCmsDiscardStep`.
  - `taken` is `taken_values` in `prepareCmsDocumentInputStep` and `validateCmsDocumentStep`, `submitted` is `submitted_fields` and `media` is `media_read` in `validateCmsDocumentStep`, and `media` is `media_read` in `prepareCmsStoreDocumentsStep`.
  - `prepareCmsTranslationsStep` takes `submitted_translations`, which was `submitted`, and answers `start_translations`, which was `start`.
  - The output of `listCmsDocumentMediaStep` holds the placement of each relation in `relationPlacements`, which was `relations`.
  - The calls of a write name the service of each model in `serviceKey`, which was `key`: in the output of `prepareCmsWriteStep`, `prepareCmsPublishStep`, `prepareCmsUnpublishStep` and `prepareCmsDeleteStep`, and in the input of `createCmsDocumentContentStep`, `updateCmsDocumentContentStep`, `deleteCmsDocumentContentStep` and `prepareCmsCacheTagsStep`.

**Fixes**
- A save no longer moves a stored block into an area that does not allow it, when a new block of the same save has an area of that name.

**Features**
- **Not in the Admin yet.** The document page and the list of the CMS show the base language only. Write translations through the Admin API or, for live content, in **Settings > Translations**.
- **Translatable fields.** A field on a `.translatable()` text column is translatable, for a `text`, `textarea`, `richtext` or `url` field. The config key `localization.defaultLocale`, one of Medusa's locales, names the base language, and a config with a translatable field must set it. The other languages are the store's locales from **Settings > Store**.
- **The Store API** answers in the locale of `?locale=` or the `x-medusa-locale` header, with the blocks and the related documents translated too. A translation written anywhere shows on the next cached read.
- **The Admin API** takes a language on a document's routes. `GET .../documents/:id?locale=` and the history with `?locale=` read a language. `POST .../documents/:id` with `mostra_locale` saves it, as a draft in a collection with drafts and live in one without. `POST .../publish` with `mostra_locale` writes the fields the draft changed over the live translations, so an edit made in **Settings > Translations** to another field stays. `POST .../unpublish` with `mostra_locale` deletes the live translations and keeps them in a draft. `GET /admin/cms/collections` answers `localization`.
- **Rules.** A translation passes the field's `serverValidation`, and at a publish its `serverPublishValidation`. A write that would erase a translation Medusa's settings hide is refused, naming the model and its hidden columns. Deleting a document, or removing a block from it, deletes their translations in every language.
- **Workflows.** `@mostrajs/cms/workflows` exports `getCmsDocumentLocaleWorkflow`, `updateCmsDocumentLocaleWorkflow`, `publishCmsDocumentLocaleWorkflow`, `unpublishCmsDocumentLocaleWorkflow`, `writeCmsTranslationsWorkflow` and `deleteCmsRowTranslationsWorkflow`, with their steps.
- `RichTextListType` of `@mostrajs/cms/shared/rich-text` names the `listType` of a rich text `list`.
