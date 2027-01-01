# @mostrajs/cms

## 0.7.0

### Minor Changes

- [#109](https://github.com/mostrajs/mostra/pull/109) [`5e91574`](https://github.com/mostrajs/mostra/commit/5e915744cacab5e6e62039385e12a96f2ab22ce2) Thanks [@kriss145](https://github.com/kriss145)! - The rich text editor is a package of its own, so a project with `richtext` fields installs `@mostrajs/rich-text-lexical` and sets it as `editor` in the config.

  **Breaking: The rich text editor is a package of its own**

  > Affects projects with a `richtext` field, and storefronts that render rich text with the plugin's renderers. Without an editor, Medusa does not start.

  Install the editor in your backend, and in your storefront when it renders rich text:

  ```bash
  npm install @mostrajs/rich-text-lexical
  ```

  Set it in the config, and add it to `plugins`:

  ```ts
  // src/cms/config.ts, before
  import { defineConfig, HeadingFeature } from "@mostrajs/cms"

  defineConfig({
    richText: {
      features: ({ defaultFeatures }) => [
        ...defaultFeatures,
        HeadingFeature({ enabledHeadingSizes: ["h2"] }),
      ],
    },
  })

  // after
  import { defineConfig } from "@mostrajs/cms"
  import { HeadingFeature, lexicalEditor } from "@mostrajs/rich-text-lexical"

  defineConfig({
    editor: lexicalEditor({
      features: ({ defaultFeatures }) => [
        ...defaultFeatures,
        HeadingFeature({ enabledHeadingSizes: ["h2"] }),
      ],
    }),
  })
  ```

  ```ts
  // medusa-config.ts
  plugins: [
    { resolve: "@mostrajs/cms", options: { config: cmsConfig } },
    "@mostrajs/rich-text-lexical",
  ],
  ```

  Without `richText` in your config, write `editor: lexicalEditor()`. A field with `features` of its own takes an editor too:

  ```ts
  // before
  body: { type: "richtext", label: "Body", features: [BoldFeature()] },

  // after
  body: {
    type: "richtext",
    label: "Body",
    editor: lexicalEditor({ features: [BoldFeature()] }),
  },
  ```

  In your storefront, change the imports:

  ```ts
  // before
  import { formatHtml } from "@mostrajs/cms/shared/rich-text"
  import { RichText } from "@mostrajs/cms/shared/rich-text/renderers/react"

  // after
  import { formatHtml } from "@mostrajs/rich-text-lexical/shared"
  import { RichText } from "@mostrajs/rich-text-lexical/shared/renderers/react"
  ```

  Your documents, your tables and the answers of the Store API stay the same, and there is no migration.

  **Highlight: An editor of your own**

  The config takes any editor that fits the types `RichTextEditor` and `RichTextFormat` of `@mostrajs/cms`. Its package registers the Admin's part with `defineRichTextEditor` of `@mostrajs/cms/admin-extensions`.

  **Behaviour changes - read before upgrading**
  - `richText` of the config and `features` of a `richtext` field are gone. The same options go to `lexicalEditor({ features })`, on `editor` of the config or of the field.
  - The feature factories, such as `BoldFeature`, `findFeature`, and the types of features and documents come from `@mostrajs/rich-text-lexical`. The type `RichTextConfig` is gone.
  - The entries `@mostrajs/cms/shared/rich-text` and `@mostrajs/cms/shared/rich-text/renderers/react` are gone. Import the same names from `@mostrajs/rich-text-lexical/shared` and `@mostrajs/rich-text-lexical/shared/renderers/react`.
  - Without the editor in `plugins`, the Admin shows a message in place of each `richtext` field and keeps its value.
  - In `GET /admin/cms/collections`, a `richtext` field has `editor` and `editorSettings` in place of `features`.

### Patch Changes

- [#113](https://github.com/mostrajs/mostra/pull/113) [`9082a87`](https://github.com/mostrajs/mostra/commit/9082a8790211f3237b1841e4af7c0d092f898e59) Thanks [@kriss145](https://github.com/kriss145)! - A form in the Admin shows the error of one item of a list, and no longer closes or blocks a save by mistake.

  **Fixes**
  - An error on one item of a list, such as a combobox value that your config no longer lists, shows under the field. Before, the form refused to save and gave no reason. A field component of your own gets the message in `errors` too.
  - An error on a block's field named `message` no longer crashes the form and loses the unsaved changes.
  - A text that starts with `pending:` can be saved. Before, the form took the text for a file and showed "Could not upload the file".
  - A file with a `%` in its URL that is not valid encoding, such as `100%.png`, no longer crashes the form.

- [#116](https://github.com/mostrajs/mostra/pull/116) [`25b4bf5`](https://github.com/mostrajs/mostra/commit/25b4bf5cc0317f51882b876b5b285299c4731774) Thanks [@kriss145](https://github.com/kriss145)! - A field in the Admin's form stays usable after a failed search, and shows a value or an error that it hid before.

  **Fixes**
  - A combobox keeps working when a search or the next page of its options fails, with the message "Could not load the options" under it. Before, one failed request disabled the field until the form was opened again. The field is still disabled when none of its options can be loaded.
  - A select shows a stored value that your config no longer lists as "Unknown value: x". Before, the select looked empty.
  - The fields of a `row` are side by side in an Admin with the package installed from npm. Before, they were one under another.
  - A text in a list of texts can no longer be removed while a save, a publish or a discard runs.
  - When the field component of a node with several fields is missing or fails, each field shows its error. Before, the form refused to save and gave no reason.

- [#118](https://github.com/mostrajs/mostra/pull/118) [`e80520a`](https://github.com/mostrajs/mostra/commit/e80520a1a6926b546345f655fe8121694fad478c) Thanks [@kriss145](https://github.com/kriss145)! - A media field in the Admin says which file could not be uploaded and why, and its library shows a failed search as an error.

  **Fixes**
  - When the server refuses a file, the field shows the file's name and the server's reason, such as `Could not upload "menu.pdf". The file type "application/pdf" is not allowed.` Before, it showed "Could not upload the file. Try again." for every error.
  - The library has no checkbox in the header of its table. Before, a click on it ticked a file that the editor had not picked.
  - A search in the library that fails shows "Could not load the files". Before, it showed "No matching files".
  - A media field of `@mostrajs/admin-ui` with no `accept`, or with an empty one, takes any type of file. Before, it refused every file.

- [#132](https://github.com/mostrajs/mostra/pull/132) [`7211f9b`](https://github.com/mostrajs/mostra/commit/7211f9b22b4656d2c9a150b41e8c463088927747) Thanks [@kriss145](https://github.com/kriss145)! - A media field for several files takes all the files that an editor drops or chooses at once, and its library uses only a file that the editor sees.

  **Fixes**
  - A media field with `multiple: true` adds every file dropped on it, and its file dialog lets an editor choose several. Before, it added the first one and gave no message. When the files are more than the field takes, it adds the first ones and shows how many it holds.
  - A new search in the media library clears the ticked file. Before, **Use file** took a file that the search had hidden.
  - **Add block** is disabled in an area that allows no block types. Before, it opened an empty menu.

  **Features**
  - `MediaDropzone`, `MediaAddControls` and `MediaFileInput` of `@mostrajs/admin-ui` take `onFiles`, which gets all the chosen files, in place of `onFile`.

- Updated dependencies [[`a81ab68`](https://github.com/mostrajs/mostra/commit/a81ab6825eca582cc9d3eb4319cd6ab1ef751744), [`ac66cc8`](https://github.com/mostrajs/mostra/commit/ac66cc8d4f9d5cfb2b594476ec680f797ae13770), [`9082a87`](https://github.com/mostrajs/mostra/commit/9082a8790211f3237b1841e4af7c0d092f898e59), [`065d54a`](https://github.com/mostrajs/mostra/commit/065d54ac921f99849b1796d0e122e0238a7eeea1), [`25b4bf5`](https://github.com/mostrajs/mostra/commit/25b4bf5cc0317f51882b876b5b285299c4731774), [`e80520a`](https://github.com/mostrajs/mostra/commit/e80520a1a6926b546345f655fe8121694fad478c), [`7211f9b`](https://github.com/mostrajs/mostra/commit/7211f9b22b4656d2c9a150b41e8c463088927747)]:
  - @mostrajs/admin-ui@0.1.1

## 0.6.0

### Minor Changes

- [#105](https://github.com/mostrajs/mostra/pull/105) [`afa23be`](https://github.com/mostrajs/mostra/commit/afa23bee4d6fc1ba9c8a248f8b82380f38f0f644) Thanks [@kriss145](https://github.com/kriss145)! - The forms of the CMS come from a package of their own, `@mostrajs/admin-ui`, which npm installs with the plugin.

  **Other changes**
  - The screens of the CMS look and work as before. The texts that your project changes under `manager-form-fields` still apply.
  - `required` in the `fieldConfigs` of a field component has the type `"always" | "publish"`, with the same values as the enum `FieldRequired`. If your code names the type, write it as `` `${FieldRequired}` ``. Comparisons with the enum work as before.

- [#107](https://github.com/mostrajs/mostra/pull/107) [`c3c740f`](https://github.com/mostrajs/mostra/commit/c3c740f196d430ace646570baaa4ae28326aee74) Thanks [@kriss145](https://github.com/kriss145)! - The config takes plain texts, such as `type: "text"`, beside the members of the enums.

  **Highlight: A config without enums**

  Write a value as a text, with no enum to import. Your editor suggests the values, and TypeScript refuses a wrong one:

  ```ts
  fields: {
    title: { type: "text", label: "Title" },
    cover: { type: "media", label: "Cover", stores: "id" },
  },
  admin: { edit: "drawer" },
  ```

  It works for `type` of a field, a layout node and a table's action, and for `edit`, `position`, `validationScope` and `stores`. A media provider takes texts in `stores` too. A config written with `FieldType.TEXT` and the other enums works as before.

  **Other changes**
  - The config types, such as `FieldConfig`, hold the texts of the enums. If your code reads a value from one into a variable of an enum type, write the type as `` `${FieldType}` ``.

### Patch Changes

- Updated dependencies [[`afa23be`](https://github.com/mostrajs/mostra/commit/afa23bee4d6fc1ba9c8a248f8b82380f38f0f644)]:
  - @mostrajs/admin-ui@0.1.0

## 0.5.0

### Minor Changes

- [#95](https://github.com/mostrajs/mostra/pull/95) [`2ec6fb5`](https://github.com/mostrajs/mostra/commit/2ec6fb5fb35b40389b29f0eb96155863efffc13c) Thanks [@kriss145](https://github.com/kriss145)! - Content can be translated: the Store API answers a document in the request's locale, and the Admin API reads, saves, publishes and unpublishes a document in each language, with drafts and versions of its own.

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

- [#87](https://github.com/mostrajs/mostra/pull/87) [`09deb77`](https://github.com/mostrajs/mostra/commit/09deb77b2250f5dad58cebb4ccf54cd0fede7d0d) Thanks [@kriss145](https://github.com/kriss145)! - An invalid CMS config, or none, stops Medusa's start, with the error in the log under `[cms]`.

  **Behaviour changes - read before upgrading**
  - Medusa no longer starts while the CMS config breaks a rule, or the plugin is registered without a `config`. Until now Medusa started, and the CMS routes answered the error. The log shows `[cms] The CMS config is invalid: <where>: <problem>`: fix the part of the config it names. The same holds for every command that loads the app, such as `medusa exec` and the scripts step of `medusa db:migrate`, which `--skip-scripts` leaves out.

  **Features**
  - A valid config logs `[cms] The CMS config is valid: <n> collections, <n> block types` when Medusa starts.

- [#90](https://github.com/mostrajs/mostra/pull/90) [`b45134d`](https://github.com/mostrajs/mostra/commit/b45134d08d1f2868da46f1f713f2900031e4f63d) Thanks [@kriss145](https://github.com/kriss145)! - The CMS workflows run independent reads at once, copy less data between steps, and read versions only where an answer uses them.

  **Behaviour changes - read before upgrading**
  - A workflow of your own built from the exported steps of `@mostrajs/cms/workflows` changes where it uses these:
    - `deleteCmsCacheStep`, which was `clearCmsCacheStep`, takes the tags to clear, which `prepareCmsCacheTagsStep` decides:
      ```ts
      const tags = prepareCmsCacheTagsStep({ collection, write })
      deleteCmsCacheStep({ tags })
      ```
    - `prepareCmsDeleteStep` and `prepareCmsUnpublishStep` take `{ collection, id }` in place of the stored document.
    - `prepareCmsOldVersionsStep` takes `{ versions, limit }`, the limit from `getCmsVersionLimitStep()`.
    - `listCmsMediaStep` no longer refuses a provider without search. Run `validateCmsMediaSearchStep()` before it.
  - A delete in a singleton collection is refused before the document is read, so an unknown id there answers 400 in place of 404.

  **Features**
  - `getCmsVersionLimitStep`, `prepareCmsCacheTagsStep` and `validateCmsMediaSearchStep` are exported from `@mostrajs/cms/workflows`.
  - A save reads and prunes old versions only once a document's version number passes `versions.maxPerDocument`.
  - The Admin's document list reads the versions of a page's published documents only.

### Patch Changes

- [#84](https://github.com/mostrajs/mostra/pull/84) [`98c08ac`](https://github.com/mostrajs/mostra/commit/98c08ac86d41bccd3b9395516f7fdbf3a9073444) Thanks [@kriss145](https://github.com/kriss145)! - The clear button of a `combobox` field stays under the overlay of a confirmation dialog, such as **Publish this document?**, instead of showing above it.

- [#98](https://github.com/mostrajs/mostra/pull/98) [`4a3e31b`](https://github.com/mostrajs/mostra/commit/4a3e31bcf84bde846cdbf38ad49deef2ee5a73c6) Thanks [@kriss145](https://github.com/kriss145)! - A rich text field saves the text you change with **Edit as Markdown**, instead of the text from before the change.

- [#94](https://github.com/mostrajs/mostra/pull/94) [`b8eaf4d`](https://github.com/mostrajs/mostra/commit/b8eaf4d448e7a66737757fb8b601f6c228a747e0) Thanks [@kriss145](https://github.com/kriss145)! - The **Mostra** item of the Admin's sidebar shows the Mostra logo in place of the default extension icon.

## 0.4.2

### Patch Changes

- [#80](https://github.com/mostrajs/mostra/pull/80) [`3d603e0`](https://github.com/mostrajs/mostra/commit/3d603e0523978ab3e2a8c05ca017a0b2521b7204) Thanks [@kriss145](https://github.com/kriss145)! - The Admin's menu shows the plugin's pages under **Mostra**, in English and Polish, in place of **Content** and **Treści**. The page heading and the breadcrumb follow it.

- [#80](https://github.com/mostrajs/mostra/pull/80) [`7bed1ea`](https://github.com/mostrajs/mostra/commit/7bed1ea5e45a1f539dfbef7b3a84e2b792fea51e) Thanks [@kriss145](https://github.com/kriss145)! - A `relationship` field holds several documents through a `manyToMany`, and the Store API answers related documents in `fields` and filters a list by dates, `$and`, `$or`, and relations.

  **Behaviour changes - read before upgrading**
  - Extend your module's service from `MostraService` in place of `MedusaService`. It takes the same models and keeps the generated methods. Without it, a Store API read that names a relation in `fields` answers `500`.

    ```ts
    import { MostraService } from "@mostrajs/cms"

    class ContentModuleService extends MostraService({
      ContentPage,
      ContentTag,
    }) {}
    ```

  - A Store API document answers `mostra_status`, always `published`. A storefront that checks the answer against its own type adds the key.

  **Features**
  - A `relationship` field on the key of ids of a `manyToMany`, such as `tag_ids`, holds a list of ids. The Admin picks several documents, and every write checks each id.
  - `mostra_created_by` and `mostra_updated_by`, the users who created and last updated a document, come when `fields` names them, such as `fields=+mostra_created_by`.
  - Related documents in `fields`, such as `fields=+tags.name` or `*tags`, once your middleware adds the paths to `req.allowed` with `allowFields`. A related document is published, and a draft one is left out.
  - `store: { filterable: true }` takes a `relationship`, `select`, `combobox`, `text_list` and `date` field. A `date` takes `$eq`, `$ne`, `$in`, `$nin`, `$gt`, `$gte`, `$lt` and `$lte`.
  - The list route takes `$and` and `$or`, and a filter per relation: `?posts[id][$exists]=true` lists the tags that have a published post.
  - Every write clears the cached Store API reads of each collection with a relation to the collection written.

## 0.4.1

### Patch Changes

- [#69](https://github.com/mostrajs/mostra/pull/69) [`3403a45`](https://github.com/mostrajs/mostra/commit/3403a45485a00fa1cfb5e9b010bbad92cc5807d4) Thanks [@kriss145](https://github.com/kriss145)! - The steps that publish, unpublish and discard a document check it in a `validate` step of their own. A publish follows the current config, and undoing a failed delete no longer loses blocks.

  **Behaviour changes - read before upgrading**
  - The upgrade needs no migration and no change of the config. The points below concern you only when you build a workflow of your own from the steps of `@mostrajs/cms/workflows`. The exported workflows take the same input and return the same result.
  - `prepareCmsPublishStep` no longer refuses a document with nothing new to publish. Call `validateCmsPublishStep` before it. It also takes `content` in place of `latest`, which is the latest snapshot without what the config no longer has:

    ```ts
    validateCmsPublishStep({ stored, latest })

    const { snapshot: content } = prepareCmsVersionSnapshotStep({
      collection: input.collection,
      document: transform({ latest }, ({ latest }) => latest?.snapshot ?? {}),
    })
    const write = prepareCmsPublishStep({
      collection: input.collection,
      stored,
      content,
    })
    ```

  - `prepareCmsUnpublishStep` no longer refuses a document that is not published. Call `validateCmsUnpublishStep({ stored })` before it.
  - `prepareCmsDiscardStep` is now `validateCmsDiscardStep`, and its input type `ValidateCmsDiscardInput`. It takes and returns the same values.
  - `deleteCmsDocumentContentStep` takes the `id` of the document in place of `stored`.
  - An error about the whole document whose message starts like an error of a field, such as `title: and slug must differ`, now comes from the Admin API as `: title: and slug must differ`. If your code reads the lines of these messages, take a line that starts with `: ` as an error without a field.

  **Fixes**
  - You can publish a draft saved before you removed a field or an area from the config. The publish was refused with `Unknown field`, and the form had no such field to correct. The draft is now published without it.
  - When a delete, a save or a publish fails and is undone, the document keeps its blocks in an area you removed from the config and its blocks nested deeper than `maxDepth`. They were deleted before.
  - A message of your own schema with a line break shows as one error at its field, not as two.
  - An error about the whole document whose message starts like `title:` no longer shows at that field.
  - A list sent to the Admin API in place of a document gets one error, without `Required` for each required field.

  **Features**
  - The package exports the type `EditMode`, which is `"page" | "drawer"`.

- [#78](https://github.com/mostrajs/mostra/pull/78) [`b0e0178`](https://github.com/mostrajs/mostra/commit/b0e01782e1373c86eb7f9953d39620bc19d237fe) Thanks [@kriss145](https://github.com/kriss145)! - The workflows that create, save and read a document skip the reads their collection does not need, and `getCmsCollectionStep` also returns whether a collection is a singleton.

  **Features**
  - `CollectionOptions`, which `getCmsCollectionStep` returns, has `singleton`.

- [#76](https://github.com/mostrajs/mostra/pull/76) [`453a82e`](https://github.com/mostrajs/mostra/commit/453a82e8f180c3deb1034841bf41eee21aebec1a) Thanks [@kriss145](https://github.com/kriss145)! - A document form stays usable when a request fails, and a save answers every error it finds at once.

  **Behaviour changes - read before upgrading**
  - An area's `minRows` and `maxRows` take a whole number from 1, and `minRows` may not be larger than `maxRows`. Any other value stops the CMS at start with an error that names the area. A `minRows: 0` or a `maxRows: 0` never limited anything, so remove it from the config.

  **Fixes**
  - When the live check of a document fails, a form no longer keeps the errors of the check before, which stopped the save.
  - A form stays open when a later read of its document fails, such as the read after a save. The error page replaced it.
  - **Unpublish** waits until the changes are saved, as **Publish** does, and says **Save your changes first**. It dropped the changes.
  - `POST /admin/cms/collections/:collection/validate` no longer reports a taken unique value in the draft of a published document, as a save takes it. A publish still refuses it.
  - In a collection without drafts, a save or a create answers the errors of `serverValidation` and `serverPublishValidation` together. Those of `serverPublishValidation` came only at the next try.
  - A text sent in place of an area gets one error, without the message of `minRows`, `maxRows` or `maxDepth`.

## 0.4.0

### Minor Changes

- [#63](https://github.com/mostrajs/mostra/pull/63) [`b2c36cd`](https://github.com/mostrajs/mostra/commit/b2c36cdace005f7ebc7a65ba7f7eba681a81939f) Thanks [@kriss145](https://github.com/kriss145)! - **Breaking:** a singleton can hold areas and edit each section in a drawer or on a page, a save checks only the sections it changes, and default values come from the config.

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

### Patch Changes

- [#58](https://github.com/mostrajs/mostra/pull/58) [`a293ebc`](https://github.com/mostrajs/mostra/commit/a293ebc8c760bcc3f4b181c9e37b76b02e971d84) Thanks [@kriss145](https://github.com/kriss145)! - `FileMediaProvider` can answer media URLs that never change, and the plugin cleans the names of uploaded files.

  **Behaviour changes - read before upgrading**
  - The plugin cleans the name of every file it uploads, through the new `normalizeFilename` of the media provider: `Café photo #A.JPG` is stored as `cafe-photo-a.jpg`, so a file key holds no space, `#` or `?`. Files you uploaded before keep their keys. To keep names as they are, override `normalizeFilename` in your provider and return the name it receives.

  **Features**
  - `publicUrl`, an option of `FileMediaProvider`: the address your files are public under, or a function of the encoded file key. With it, a media field's URL is built from its file key and stays the same on every read, so a storefront can cache it. Without it, the URL comes from the file provider, which on S3 is a signed URL that expires.

  ```ts
  media: {
    provider: {
      resolve: FileMediaProvider,
      options: { publicUrl: "https://cdn.example.com" },
    },
  }
  ```

## 0.3.0

### Minor Changes

- [#47](https://github.com/mostrajs/mostra/pull/47) [`c9e7eb9`](https://github.com/mostrajs/mostra/commit/c9e7eb960109cf0e504fa32c1ded75216b2b1ccb) Thanks [@kriss145](https://github.com/kriss145)! - **Breaking:** the fields that Mostra itself uses in your models and in the APIs now start with `mostra_`, so they cannot clash with your own.

  **Behaviour changes - read before upgrading**
  - Add the prefix to these names in your models, config, code and storefront:
    - a collection: `status`, `published_at`, `created_by`, `updated_by` and the relation `areas`
    - a block type: `rank` and the relation `area`, whose column becomes `mostra_area_id`
    - the area model: `name` and `parent_id`
    - the APIs: `block_type`, `allowed`, `has_unpublished_changes`, `published_version`, and `base_version` in a request body
    - the config's table columns: `status` and `published_version`
  - Your own fields and Medusa's, such as `id` and `created_at`, keep their names. So do the config key `areas`, the inputs of the workflows, the events and the fields of a version.
  - Back up the database, then run `npx medusa db:generate` for your module. **Do not run the generated migration as it is:** it drops `created_by` and `updated_by` with their values. Replace its statements with renames, such as `alter table "content_page" rename column "created_by" to "mostra_created_by";`. Rename the constraints `<table>_status_check` and `<table>_area_id_foreign` and the index `IDX_<table>_area_id` the same way.
  - Run `npx medusa db:migrate` in the same deploy. It also updates the stored versions.
  - Names that start with `mostra_` belong to Mostra. The plugin refuses a column, a relation or an area of yours that starts with it.

  **Features**
  - `collectionColumns()`, `blockColumns()` and `areaColumns()` add the plugin's columns to a model. They are optional.

## 0.2.4

### Patch Changes

- [#45](https://github.com/mostrajs/mostra/pull/45) [`b6a8442`](https://github.com/mostrajs/mostra/commit/b6a844274af337e7fcb562ef4856c9957a6b472e) Thanks [@kriss145](https://github.com/kriss145)! - The plugin's table is now `mostra_cms_version` and its module key is `mostra_cms`, so neither can clash with a name in your project.

  **Behaviour changes - read before upgrading**
  - The table `cms_version` is renamed to `mostra_cms_version`, and every version and draft stays in it. Run `npx medusa db:migrate` in the same deploy as the upgrade: until it runs, the plugin cannot read or save versions. Do not rename the table by hand, because the migration then fails.
  - If your own SQL or Query calls read `cms_version`, change the name to `mostra_cms_version`.
  - If your code resolves the plugin's module with `container.resolve("cms")`, change the key to `"mostra_cms"`. The generated methods of its service follow the table's name: `listCmsVersions` is now `listMostraCmsVersions`.
  - Table names that start with `mostra_` belong to Mostra. Medusa does not start when the model of a collection, the model of a block type, or the area model has such a table. Give that table a name of your own.

  **Fixes**
  - A module of your own under the key `cms` no longer takes the place of the plugin's module.

## 0.2.3

### Patch Changes

- [#42](https://github.com/mostrajs/mostra/pull/42) [`cba3193`](https://github.com/mostrajs/mostra/commit/cba319324b72a035ee8958c950ce92931f86baa6) Thanks [@kriss145](https://github.com/kriss145)! - A combobox of products or product categories needs no Admin code: name the built-in hook `mostra:products` or `mostra:product-categories` in its config.

  **Behaviour changes - read before upgrading**
  - Names that start with `mostra:` belong to the plugin. `defineOptionsHook` and `defineFieldComponent` register no such name and say why in the browser's console. Medusa does not start when a config names a `mostra:` hook the plugin does not ship, or names one on a `relationship`. A hook or component of yours under such a name takes a name of your own.

  **Features**
  - **`mostra:products`** - lists the store's products by title and stores their ids, searched as the editor types and loaded a page at a time.
  - **`mostra:product-categories`** - the same over product categories, by name.
  - Both work with `multiple` and `max`, and show the stored records' labels in the form and in the document tables. To change what one shows, copy its file from the plugin's source and register it under a name of your own, as [Built-in hooks](https://github.com/mostrajs/mostra/blob/develop/packages/cms/docs/options/hooks.md#built-in-hooks) shows.

## 0.2.2

### Patch Changes

- [#36](https://github.com/mostrajs/cms/pull/36) [`83c9ead`](https://github.com/mostrajs/cms/commit/83c9ead7ddf48b37549b0b79af2468a0607790f1) Thanks [@kriss145](https://github.com/kriss145)! - The Admin's document list takes a `limit` of 100 at most, and the plugin no longer has a health route.

  **Behaviour changes - read before upgrading**
  - `GET /admin/cms/collections/:collection/documents` answers `400` to a `limit` over 100, as the version and media lists do. Read more documents page by page with `offset`.
  - `GET /admin/cms/health` is removed and answers `404`. Medusa's own `GET /health` checks the server. A CMS config that does not resolve shows on every CMS route as a `500` with its problem, and `validateConfig(config)` from `@mostrajs/cms` finds it in a test of your project.

## 0.2.1

### Patch Changes

- [#31](https://github.com/mostrajs/cms/pull/31) [`2a8444a`](https://github.com/mostrajs/cms/commit/2a8444aca1bf07a5c03fbbddf643db1936cac039) Thanks [@kriss145](https://github.com/kriss145)! - The rich text editor gains Markdown shortcuts, a Markdown view and a drag handle, and each of its tools is a feature a field can leave out.

  **Behaviour changes - read before upgrading**

  - A field whose `features` is a list of its own shows no full-screen button until the list holds `FullScreenFeature()`. A field on the defaults, or with a function of `defaultFeatures` or `rootFeatures`, keeps it.

  **Features**

  - **`MarkdownShortcutsFeature()`** - Markdown typed or pasted, such as `## `, `- ` or `**bold**`, turns into what the field's features allow. On by default.
  - **`DragHandleFeature()`** - a paragraph, heading, list or quote moves above or below another by the handle beside it. On by default.
  - **`FullScreenFeature()`** - the button that opens the editor over the whole Admin. On by default.
  - **`MarkdownViewFeature()`** - the field edited as Markdown from the editor's **Actions** menu, and saved as the same document. Underline, subscript and superscript lose their format when the view opens, and undo brings it back. Off by default.
  - `RichTextFeatureKey` has the keys `markdownShortcuts`, `dragHandle`, `fullScreen` and `markdownView`, which an exhaustive `switch` handles.

- [#34](https://github.com/mostrajs/cms/pull/34) [`9c45ac5`](https://github.com/mostrajs/cms/commit/9c45ac57c9d6f0922982ad37921bf24c1b39d439) Thanks [@kriss145](https://github.com/kriss145)! - A rich text field can hold horizontal rules, which `HorizontalRuleFeature()` turns on.

  **Features**

  - **`HorizontalRuleFeature()`** - a toolbar button inserts a rule between blocks, and `---` alone on a line makes one. Off by default.
  - The renderers write a rule as `<hr>`, under the component key `horizontalRule`.
  - `RichTextFeatureKey` has the key `horizontalRule`, which an exhaustive `switch` handles.

## 0.2.0

### Minor Changes

- [#26](https://github.com/mostrajs/cms/pull/26) [`298f915`](https://github.com/mostrajs/cms/commit/298f915cb54b3d533fa40cfe8bd79cd6376f0f6f) Thanks [@kriss145](https://github.com/kriss145)! - The plugin's exports drop the `Cms` prefix: `CmsTableConfig` is `TableConfig`, `defineCmsOptionsHook` is `defineOptionsHook`. Three take another name: `CmsText` is `ConfigText`, `CmsDocument` is `DocumentRow`, and `CmsBlockPlace` is `BlockPlaceLevel`. The workflows and steps keep their names. `ConfigValue`, `DefaultsValue`, `RichTextTextFormat`, `ResolvedRichTextFeatureOf` and `CmsDocumentSource` are no longer exported.

- [#26](https://github.com/mostrajs/cms/pull/26) [`24be38d`](https://github.com/mostrajs/cms/commit/24be38da53868f85f2be0bf54c79238f4396af4a) Thanks [@kriss145](https://github.com/kriss145)! - Rich text has an entry of its own, `@mostrajs/cms/shared/rich-text`, with shorter names, and `@mostrajs/cms/shared` keeps the sanitizers and the slug.

  **Behaviour changes - read before upgrading**
  - Import rich text from `@mostrajs/cms/shared/rich-text`, and rename what you use:

    | Before, from `@mostrajs/cms/shared` | Now, from `@mostrajs/cms/shared/rich-text` |
    | ----------------------------------- | ------------------------------------------ |
    | `validateRichText`                  | `validateDocument`                         |
    | `parseRichText`                     | `parseDocument`                            |
    | `isRichTextEmpty`                   | `isDocumentEmpty`                          |
    | `buildRichTextRenderTree`           | `buildRenderTree`                          |
    | `findRichTextFeature`               | `findFeature`                              |
    | `DEFAULT_RICH_TEXT_FEATURES`        | `DEFAULT_FEATURES`                         |
    | `RICH_TEXT_HEADINGS`                | `HEADINGS`                                 |

    `formatHtml`, `formatPlainText`, the feature factories and the `RichText*` and `Render*` types keep their names and move to the new entry too. The package root exports `findFeature` in place of `findRichTextFeature`. `RichText` stays in `@mostrajs/cms/shared/rich-text/renderers/react`.

    ```ts
    // before
    import { escapeHtml, formatHtml, parseRichText } from "@mostrajs/cms/shared"
    // now
    import { escapeHtml } from "@mostrajs/cms/shared"
    import { formatHtml, parseDocument } from "@mostrajs/cms/shared/rich-text"
    ```

### Patch Changes

- [#26](https://github.com/mostrajs/cms/pull/26) [`e0268a2`](https://github.com/mostrajs/cms/commit/e0268a2841d1173ccca606b07fa4d41dca502eb3) Thanks [@kriss145](https://github.com/kriss145)! - The rich text editor shows lists and bold italic text as they are saved on a project that installs the plugin from npm, and it follows a field that is disabled or enabled after it shows.

  **Behaviour changes - read before upgrading**
  - `DEFAULT_FEATURES` and the features a `richText.features` function gets are typed as read-only lists. A config that pushes into `DEFAULT_FEATURES`, `defaultFeatures` or `rootFeatures`, or types them as `ResolvedRichTextFeature[]`, fails to compile. Build a new list instead:

    ```ts
    features: ({ defaultFeatures }) => [
      ...defaultFeatures.filter(({ key }) => key !== "heading"),
      HeadingFeature({ enabledHeadingSizes: ["h2"] }),
    ]
    ```

  **Fixes**
  - A bulleted list shows its bullets and a numbered list its numbers, where both showed no marker.
  - Text that is both bold and italic shows in italic too.
  - The last paragraph leaves no empty space below it.
  - A rich text field of the form toolkit that a form disables after it shows becomes read-only, and editable again once enabled, where only its toolbar changed.
  - A save refuses a rich text document nested more than 64 levels deep with a `400` at the field, where a very deep one failed with a `500`. The renderers already drop what sits below that level.
  - A save refuses a link whose title holds a control character, and a text format holding a bit Lexical gives no format.
  - A rich text field whose editor fails, on a stored text it cannot read or a chunk that fails to load, shows a message in its place, and the rest of the form keeps its changes.

- [#26](https://github.com/mostrajs/cms/pull/26) [`b675367`](https://github.com/mostrajs/cms/commit/b675367dac6c3c89680497a62cecc7e4d13979c9) Thanks [@kriss145](https://github.com/kriss145)! - A rich text field offers underline, strikethrough, inline code, subscript, and superscript, and the plugin's renderers draw them as `<u>`, `<s>`, `<code>`, `<sub>`, and `<sup>`.

  **Behaviour changes - read before upgrading**
  - A rich text field that uses the default features shows the five new format buttons after the upgrade. So does a config whose `richText.features` is a function of `defaultFeatures`. To keep the fields as they were, filter the five out in the config's `richText.features`:

    ```ts
    features: ({ defaultFeatures }) =>
      defaultFeatures.filter(
        ({ key }) =>
          ![
            "underline",
            "strikethrough",
            "inlineCode",
            "subscript",
            "superscript",
          ].includes(key)
      )
    ```

  - A storefront that renders rich text by hand and ignores the new format bits shows such text unstyled. [The rich text format](https://github.com/mostrajs/cms/blob/develop/docs/rendering-rich-text.md#the-rich-text-format) lists every bit.

  **Features**
  - `UnderlineFeature()`, `StrikethroughFeature()`, `InlineCodeFeature()`, `SubscriptFeature()`, and `SuperscriptFeature()`, from the package root and `@mostrajs/cms/shared/rich-text`.
  - The render keys `underline`, `strikethrough`, `inlineCode`, `subscript`, and `superscript`, for your own component of each.
  - A save refuses a text that is both subscript and superscript.

- [#24](https://github.com/mostrajs/cms/pull/24) [`67e8a94`](https://github.com/mostrajs/cms/commit/67e8a94c073ee29203a697f8daf1383480322f06) Thanks [@kriss145](https://github.com/kriss145)! - The last button of a rich text toolbar opens the editor over the whole Admin, and Escape closes it with the text and undo kept.

- [#26](https://github.com/mostrajs/cms/pull/26) [`b1f2b03`](https://github.com/mostrajs/cms/commit/b1f2b034dbc081663eb21a90803dcdb28df54d95) Thanks [@kriss145](https://github.com/kriss145)! - The bold and italic buttons of a rich text toolbar show their letters in bold and in italic on a project that installs the plugin from npm.

## 0.1.3

### Patch Changes

- [#21](https://github.com/mostrajs/cms/pull/21) [`85c78da`](https://github.com/mostrajs/cms/commit/85c78daa40bf210c9c4e4e975aa20de04299096a) Thanks [@kriss145](https://github.com/kriss145)! - In the document form, a field's description sits under its input, so the fields of a row line up whether or not each one has a description.

- [#19](https://github.com/mostrajs/cms/pull/19) [`0dcbdf2`](https://github.com/mostrajs/cms/commit/0dcbdf2109dde917c1fcd4f835ba96d216fd96b8) Thanks [@kriss145](https://github.com/kriss145)! - A storefront installs the plugin without Medusa's backend and renders a rich text field with the plugin's own code: `RichText` from `@mostrajs/cms/shared/rich-text/renderers/react`, or HTML from `formatHtml` in `@mostrajs/cms/shared`.

  **Features**
  - `RichText`, a React component that renders in a server or a client component, on React 18 or 19, and takes your own component for any element, such as a router's link.
  - `formatHtml`, for a storefront in any framework, and `buildRichTextRenderTree` for a renderer of your own.
  - Every text and attribute is escaped, and a link is written only when its URL is safe. A node the renderer does not know renders as its children, with a warning.
  - `escapeHtml` and `isSafeLinkUrl` in `@mostrajs/cms/shared`, for any value you write into HTML.
  - Every peer dependency is optional and `react` takes 18 or 19, so a storefront that installs the plugin gets no Medusa package and no Admin library.

## 0.1.2

### Patch Changes

- [#17](https://github.com/mostrajs/cms/pull/17) [`d297ebd`](https://github.com/mostrajs/cms/commit/d297ebd4bf41798b7f54ddf318257fa8bfc56893) Thanks [@kriss145](https://github.com/kriss145)! - The Admin's forms, tabs and rich text editor look as intended in a project that installs the plugin from npm.

  **Fixes**
  - A form with tabs shows only the open tab's fields, where it showed every tab's fields at once.
  - The rich text editor keeps its height when empty, its redo button shows a mirrored arrow, and a quote shows its left border.
  - A link in the rich text editor takes Medusa's interactive colour on hover, in place of an underline the Admin never drew.
  - A block's sections are divided by a line, with none above the first.

- [#14](https://github.com/mostrajs/cms/pull/14) [`6d27584`](https://github.com/mostrajs/cms/commit/6d2758467d27349bb896ee3c78fec2941fe81582) Thanks [@kriss145](https://github.com/kriss145)! - The package's description on npm is shorter and matches the README: a CMS inside your Medusa v2 project, with content as data models, edited in the Admin and served by the Store API.

- [#16](https://github.com/mostrajs/cms/pull/16) [`83d6e94`](https://github.com/mostrajs/cms/commit/83d6e947768dbb524ec717a4cefc81ec084e71bd) Thanks [@kriss145](https://github.com/kriss145)! - `translationKey(key, options?)` names a translation as a text of the config, in place of a `({ t }) => t(key)` function of your own.

  **Features**
  - `translationKey` is exported from `@mostrajs/cms` and takes the options of `t`, `ns` included: `label: translationKey("page.singular")`.
  - The README's basic setup says that a label written as a string shows the same in every language, and links to the page on translations.

## 0.1.1

### Patch Changes

- [#12](https://github.com/mostrajs/cms/pull/12) [`5c11c9d`](https://github.com/mostrajs/cms/commit/5c11c9de9671d873047399219c505599d26d3319) Thanks [@kriss145](https://github.com/kriss145)! - Clearer error messages, and documentation that is easier to read.

  - **Messages.** These messages now say what is wrong in plainer words. If your code or tests match one of them, update the text:
    - `The media provider "<identifier>" does not support search`, when the Admin searches a provider without `list`
    - `media "<field>" stores "url", but the media provider "<identifier>" stores only "id"`, at startup
    - `admin "edit" needs "page" or "drawer"`, at startup
    - `admin "edit" "drawer" takes no "drafts: true", as a drawer shows no status and cannot publish`, at startup
    - `a singleton takes no "drafts: true", as its page shows no status, publish actions, or version history`, at startup
    - `field "<name>" is filterable, but only a boolean field can be filterable`, at startup
    - `Options unavailable: no hook named "<name>" is registered`, in the Admin, in English and Polish
  - **Documentation.** Every page is laid out for scanning, with options in tables, data shapes and responses in code blocks, and failures in lists, and it is written in plainer English. It now also covers the save checks of blocks, the startup checks of tables, singletons and store lists, the media routes' errors, and when `serverPublishValidation` runs.

## 0.1.0

### Minor Changes

- [#7](https://github.com/mostrajs/cms/pull/7) [`d325210`](https://github.com/mostrajs/cms/commit/d325210ae6e0dd261ea02fe711b0b747370a7b9e) Thanks [@kriss145](https://github.com/kriss145)! - The first release of Mostra as `@mostrajs/cms`: a CMS inside your Medusa v2 project, with content modelled as Medusa data models, edited in Medusa Admin and served through the store API.

  **Moving from `@codee-sh/medusa-plugin-cms`**

  - This is the plugin published as `@codee-sh/medusa-plugin-cms` up to `0.1.1`, under its new name; that package is deprecated. No data, table, route or config key changes.
  - Swap the package: `npm uninstall @codee-sh/medusa-plugin-cms` and `npm install @mostrajs/cms`.
  - Rename every import and the plugin's `resolve` in `medusa-config.ts` from `@codee-sh/medusa-plugin-cms` to `@mostrajs/cms`, its `/workflows`, `/admin-extensions` and `/shared` entry points with it, then delete `node_modules/.vite` before starting the Admin.

  **Features**

  - **Content model**
    - Collections and singletons as Medusa data models in a module of your own, described by one typed config
    - Blocks in areas, ordered and nested, for page builders and repeated content
    - Fields: text, number, boolean, date, select, combobox, text list, slug, URL, rich text, media and relationships between collections
  - **Editing in Medusa Admin**
    - Pages under **Content**: routes that group collections, tables with filters and sorting, forms in sections and tabs, editing on a page or in a drawer
    - Drafts and versions per collection: **Publish**, **Unpublish**, **Discard changes** and a version history to restore from
    - Rich text edited with Lexical, with the features you allow per field
    - Validation with Zod schemas on the server, mirrored in the form, and your own rules in a `validate` hook
    - Extensions: your own field components, options loaded by a hook, widgets in the plugin's pages
    - Admin texts in English and Polish, and your config's texts translatable
  - **Media**
    - Media fields over Medusa's File Module, or a media provider of your own
  - **Safe input**
    - Links checked against a link policy, `javascript:` and `data:` never allowed, control characters refused
  - **Store and backend**
    - Store API for published documents: a list, by id or by slug, with field selection, filters and paging
    - Admin API, workflows, steps and document events exported for your own routes and subscribers

  **Getting started**

  - `npm install @mostrajs/cms`
  - Write a module with your content models and a CMS config with `defineConfig`, and register the plugin with `options: { config }` in `medusa-config.ts`
  - Run `npx medusa db:generate <your module>` and `npx medusa db:migrate`
  - The whole setup is in the [README](https://github.com/mostrajs/cms/tree/v0.1.0#basic-setup)

  **Documentation**

  - [Models](https://github.com/mostrajs/cms/blob/v0.1.0/docs/models.md)
  - [Collections, drafts and singletons](https://github.com/mostrajs/cms/blob/v0.1.0/docs/collections.md)
  - [Blocks and areas](https://github.com/mostrajs/cms/blob/v0.1.0/docs/blocks.md)
  - [Fields](https://github.com/mostrajs/cms/blob/v0.1.0/docs/fields.md)
  - [Media](https://github.com/mostrajs/cms/blob/v0.1.0/docs/media.md)
  - [Validation](https://github.com/mostrajs/cms/blob/v0.1.0/docs/validation.md)
  - [The Admin](https://github.com/mostrajs/cms/blob/v0.1.0/docs/admin.md)
  - [Field components](https://github.com/mostrajs/cms/blob/v0.1.0/docs/field-components.md)
  - [Translations](https://github.com/mostrajs/cms/blob/v0.1.0/docs/translations.md)
  - [Store API](https://github.com/mostrajs/cms/blob/v0.1.0/docs/store-api.md)
  - [Workflows and events](https://github.com/mostrajs/cms/blob/v0.1.0/docs/workflows.md)

## Published as `@codee-sh/medusa-plugin-cms`

The same plugin, under its first name, up to `0.1.1`. That package is deprecated; `@mostrajs/cms` continues it.

### `@codee-sh/medusa-plugin-cms@0.1.1`

#### Patch Changes

- [#5](https://github.com/mostrajs/cms/pull/5) [`625f645`](https://github.com/mostrajs/cms/commit/625f6456142d782868a86fa9e95b648d1ac8d97a) Thanks [@kriss145](https://github.com/kriss145)! - The package holds the compiled plugin again. `0.1.0` was published without its build - only its type declarations - so Medusa could not load it; install `0.1.1` or later instead.

### `@codee-sh/medusa-plugin-cms@0.1.0`

#### Minor Changes

- [#1](https://github.com/mostrajs/cms/pull/1) [`2de6562`](https://github.com/mostrajs/cms/commit/2de65620c44e5e0f453a38f7dc119f674ba41419) Thanks [@kriss145](https://github.com/kriss145)! - The first public release: a CMS inside your Medusa v2 project, with content modelled as Medusa data models, edited in Medusa Admin and served through the store API.

  **Features**

  - **Content model**
    - Collections and singletons as Medusa data models in a module of your own, described by one typed config
    - Blocks in areas, ordered and nested, for page builders and repeated content
    - Fields: text, number, boolean, date, select, combobox, text list, slug, URL, rich text, media and relationships between collections
  - **Editing in Medusa Admin**
    - Pages under **Content**: routes that group collections, tables with filters and sorting, forms in sections and tabs, editing on a page or in a drawer
    - Drafts and versions per collection: **Publish**, **Unpublish**, **Discard changes** and a version history to restore from
    - Rich text edited with Lexical, with the features you allow per field
    - Validation with Zod schemas on the server, mirrored in the form, and your own rules in a `validate` hook
    - Extensions: your own field components, options loaded by a hook, widgets in the plugin's pages
    - Admin texts in English and Polish, and your config's texts translatable
  - **Media**
    - Media fields over Medusa's File Module, or a media provider of your own
  - **Safe input**
    - Links checked against a link policy, `javascript:` and `data:` never allowed, control characters refused
  - **Store and backend**
    - Store API for published documents: a list, by id or by slug, with field selection, filters and paging
    - Admin API, workflows, steps and document events exported for your own routes and subscribers

  **Getting started**

  - `npm install @codee-sh/medusa-plugin-cms`
  - Write a module with your content models and a CMS config with `defineConfig`, and register the plugin with `options: { config }` in `medusa-config.ts`
  - Run `npx medusa db:generate <your module>` and `npx medusa db:migrate`
  - The whole setup is in the [README](https://github.com/mostrajs/cms/tree/medusa-plugin-cms-v0.1.0#basic-setup)

  **Documentation**

  - [Models](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/models.md)
  - [Collections, drafts and singletons](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/collections.md)
  - [Blocks and areas](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/blocks.md)
  - [Fields](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/fields.md)
  - [Media](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/media.md)
  - [Validation](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/validation.md)
  - [The Admin](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/admin.md)
  - [Field components](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/field-components.md)
  - [Translations](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/translations.md)
  - [Store API](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/store-api.md)
  - [Workflows and events](https://github.com/mostrajs/cms/blob/medusa-plugin-cms-v0.1.0/docs/workflows.md)
