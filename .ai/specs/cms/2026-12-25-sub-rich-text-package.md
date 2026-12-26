# Rich Text Editor Packages

**Date:** 2026-12-25
**Status:** active
**Task:** MOS-111
**Area:** cross-cutting
**Related:** [main-spec](./2026-11-04-main-spec.md) (D31, D33, D36), [sub-admin-ui](../media/ended/2026-12-25-sub-admin-ui.md), [sub-rich-text-blocks](./2026-11-29-sub-rich-text-blocks.md), [sub-storefront-rendering](./ended/2026-11-29-sub-storefront-rendering.md)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-25-sub-rich-text-package.md`

## TLDR

The CMS stops knowing its rich text editor. It defines a contract, and a package per editor fulfils it. The first is `@mostrajs/rich-text-lexical`, in `packages/rich-text-lexical/`, with today's editor, format, checks and renderers. A host installs it and names it in the config. Another editor, such as Tiptap, is later a package of its own and changes nothing in the CMS.

This is a breaking change for a host with a `richtext` field. Stored documents do not change.

## Decisions

- **R1. The CMS defines the contract, and the editor's package depends on the CMS (user, 2026-12-25).** Payload has the same shape: the contract is in its core, and `@payloadcms/richtext-lexical` depends on the core. Rejected: the CMS depends on the Lexical package, as a second editor would then change the CMS.
- **R2. The host installs an editor and names it in the config (user, 2026-12-25).** The CMS has no default editor, because a default would make it depend on one.
- **R3. The package is named after its editor (user, 2026-12-25).** The stored document is Lexical's JSON, and the checks and the renderers read that JSON. An editor with another format has checks and renderers of its own.
- **R4. The link policy and the checks of a URL stay in `@mostrajs/cms/shared` (user, 2026-12-25).** The CMS's `url` fields and a storefront use them, and the editor's package imports them from there. Rejected: `@mostrajs/admin-ui/shared`, as a storefront must not import an Admin package. Rejected: a fourth package, as it is not needed.
- **R5. An editor works only with the CMS (user, 2026-12-25).** Nobody needs one outside it today.
- **R6. The editor is set at the top level of the config, and a field may set its own (user, 2026-12-25).** Both use the key `editor`, which takes the place of `features`, as in Payload. Fields with different editors can then be in one project. Rejected: `richText: { editor }`, as `richText` would have one key.
- **R7. The CMS and the editor have version numbers of their own (user, 2026-12-25).** The range of the peer says which versions fit. Rejected: one number for both, with `fixed` of Changesets, as every fix of one package would release the other with no change.
- **R8. The Admin without the editor of a field leaves the content to the server (user, 2026-12-25).** The editor can still save the rest of the document. Detail: [A missing editor in the Admin](#a-missing-editor-in-the-admin).
- **R9. The contract and the package are built in one phase (user, 2026-12-25).** Rejected: a first phase with today's editor behind the contract inside the CMS, as its code would be written only to be moved.
- **R10. The contract is a type, and an editor is a plain object (user, 2026-12-25).** The types are in `packages/cms/src/lib/config/admin-shared/types/rich-text-editor.ts`. Rejected: a base class, as an editor has no state and no shared code to inherit.
- **R11. Blocks inside the editor need more of the CMS later (user, 2026-12-25).** For [sub-rich-text-blocks](./2026-11-29-sub-rich-text-blocks.md) the CMS will export its check of fields to the editor's package, and the contract will get an optional function for media and relations. Neither is built here.
- **R12. The CMS loads the editor and shows the messages around it (user, 2026-12-25).** The input of the CMS has the lazy load, the error boundary and the texts for loading, a failed load and a missing editor. `load` of a package names its editor directly. Rejected: the same code in the package, as each editor would repeat it.
- **R13. A step of its own prepares the document the Admin reads (user, 2026-12-25).** Detail: [Where a read parses a document](#where-a-read-parses-a-document). Rejected: the step that lists the media, as it would have two jobs and also runs in a save, where no answer is built.

## Problem

- The CMS has 5,494 lines of one editor: 3,121 of the field, 2,141 of the format and 232 of the checks of its features. It depends on nine Lexical packages.
- 19 more files import the format by path, so another editor would change each of them.
- [sub-rich-text-blocks](./2026-11-29-sub-rich-text-blocks.md) needs the CMS's field configs inside the editor. A package that the CMS depends on could not import them.

## Current State and Evidence

- `packages/cms/src/admin/components/manager-form-fields/fields/richtext-field/` - the editor. `richtext-field.tsx` loads it lazily, so Lexical loads when a field first shows.
- `packages/cms/src/shared/rich-text/` - the format: features, checks, render tree, HTML and the React renderer.
- `packages/cms/src/lib/field/rich-text/` - resolves the `features` of the config and of a field, and refuses invalid ones at the start of Medusa. A function of `features` gets `defaultFeatures`, and on a field `rootFeatures` too.
- What the CMS does with a document: `parseDocument` when it reads a row, `isDocument` and `isDocumentEmpty` for a required field, a write and a translation, `validateDocument` in `buildValueSchema`, and `formatPlainText` in `format-field-value.ts`.
- `lib/field/admin-shared/schema/build-value-schema.ts` and `utils/is-filled.ts` run on the server and in the Admin, by the same code. The contract must give both sides the same functions.
- `GET /admin/cms/collections` hands the Admin each field as JSON, so a function in the registry does not reach it.
- `packages/cms/src/admin-extensions/registry.ts` - a host's Admin code is registered by name on `globalThis`, so every copy of the module shares it.
- `@medusajs/admin-vite-plugin` 2.22.7, `dist/index.js` - a plugin's bundle imports `src/admin/cell-renderers.tsx` when the file exists (`generateVirtualCellRendererModule`). Its `cellRendererModule` is an empty object, as the file only has to run. So a plugin registers its code in the same file as a host.
- **Inference:** a plugin's `src/admin/cell-renderers.tsx` runs when the Admin starts, so it registers the editor before a form opens. The code of Medusa supports it, and P1.6 checks it in a host.
- `@medusajs/workflows-sdk` - `resolveValue` and `parseStringifyIfNecessary` copy the data between steps, and the data of `transform()`, as JSON. The copy has no functions, so a `format` never reaches a `transform()`. `buildAdminReadWithMedia` parses rich text in one, in six workflows.
- `packages/cms/src/shared/` imports nothing of `src/lib/`, so the types of the contract cannot be used there.
- TypeScript refuses an editor's narrower parameter types on a function written as a property, and takes them on a method. So the functions of the contract are methods.
- `packages/cms/package.json` - the entries `./shared/rich-text` and `./shared/rich-text/renderers/react`. The package root exports the 17 feature factories, `findFeature` and the types.

## Target Behavior

- With `lexicalEditor()` in the config, the editor, the checks and the rendered output are the same as today.
- Medusa does not start when a `richtext` field has no editor. The message names the field and says what to install and set. It names no package, and links to the page on rich text, which lists the editors (user, 2026-12-26).
- A document saved before the change opens, saves and renders the same.
- When the Admin has no editor under the name a field gives, the field shows a message, its value stays, and the server still checks it.
- A page without a rich text field loads no Lexical, and neither does a storefront.

## Proposed Solution

```
@mostrajs/admin-ui <── @mostrajs/cms <── @mostrajs/rich-text-lexical ──> lexical
                        the contract      fulfils it
```

`@mostrajs/rich-text-lexical` is a Medusa plugin, built with `medusa plugin:build` as the CMS is. It has no module and no routes. As a plugin, its Admin code loads without a line in the host's `src/admin/`.

```
packages/rich-text-lexical/src/
├── lib/                  lexicalEditor and the checks of the features; the package root
├── shared/               the format, from the CMS's shared/rich-text/
│   └── renderers/react/  the React renderer
└── admin/
    ├── editor/           the editor, from richtext-field/richtext-editor/
    ├── i18n/             the editor's texts
    └── cell-renderers.tsx  registers the editor when the Admin starts
```

How the parts meet:

1. The host's config calls `lexicalEditor(options)`, which returns the editor's name, its format and the function that resolves its options.
2. The registry resolves the options of each `richtext` field when Medusa starts. The field gets `editor`, the name, and `editorSettings`, plain JSON. On the server it also gets `format`, the functions.
3. `GET /admin/cms/collections` leaves `format` out.
4. The Admin finds the format under the name in `editor`, and puts it back on the fields in the hook that reads the collections, where their texts are translated today. The checks then run by the same code on both sides.
5. The CMS's input loads the editor that is registered under the same name, and draws it.

### Alternatives Considered

- **A library, with a line of registration in the host's Admin:** one more step, and a host that misses it sees no editor. It is the fallback if the registration fails in P1.6.
- **The name of a package in the config, which the CMS imports:** the config would lose its types, and the browser cannot import by a name from a config.

## Contracts

### The config

```ts
import { lexicalEditor, HeadingFeature } from "@mostrajs/rich-text-lexical"

defineConfig({
  editor: lexicalEditor(),
  // on a field, optional
  // editor: lexicalEditor({ features: ({ rootFeatures }) => [...rootFeatures, HeadingFeature()] })
})
```

```ts
// medusa-config.ts
plugins: ["@mostrajs/cms", "@mostrajs/rich-text-lexical"]
```

- The config's `richText`, its type `RichTextConfig`, and a field's `features` are gone. The same options go to `lexicalEditor({ features })`, with `defaultFeatures` and `rootFeatures` as today.
- `rootFeatures` are the features of the config's editor. When a field's editor has another name, or the config has none, they are the default ones.

### What an editor gives the server

`@mostrajs/cms` exports these types:

```ts
export type RichTextFormat<TSettings = unknown> = {
  /** Reads a stored text or an object as a document, or `null`. */
  parse(value: unknown): object | null
  isDocument(value: unknown): boolean
  isEmpty(document: object): boolean
  /** The message of the first error, or `undefined`. */
  findError(document: unknown, settings: TSettings): string | undefined
  formatPlainText(document: object): string
}

export type RichTextSettingsInput<TSettings = unknown> = {
  /** The settings of the config's editor, when it has the same name as the field's. */
  rootSettings?: TSettings
}

export type RichTextEditor<TSettings = unknown> = {
  /** The name the Admin registers the editor under, such as `lexical`. */
  name: string
  format: RichTextFormat<TSettings>
  /** Resolves the options to plain JSON. Throws an `Error` with a message for the developer. */
  prepareSettings(input: RichTextSettingsInput<TSettings>): TSettings
}
```

The CMS adds the place, such as the field, to a message `prepareSettings` throws, and turns it into a config error. The functions of a format are pure, and they never throw on a value they cannot read.

On the server a `richtext` field without a `format` is a bug, so code that needs the `format` throws. A `null` in its place would delete the content at the next save.

### Where a read parses a document

A step reads the `format` from the registry itself, as no step and no `transform()` can hand it on:

- `list-cms-document-media` returns the media records alone. The input `media_read` of the steps that take them keeps its name.
- A new step, `prepare-cms-admin-document`, takes the Admin's read and the media records, and returns the read with its rich text parsed and its media in place. It takes the place of the `transform()` with `buildAdminReadWithMedia` in the workflows that get, create, update, publish, unpublish and discard.
- `prepare-cms-store-documents` and `validate-cms-document` build the placement of media and rich text from the registry.

The answers of the routes do not change.

### What an editor gives the Admin

`@mostrajs/cms/admin-extensions` gets `defineRichTextEditor`, and the store on `globalThis` a map for it:

```ts
defineRichTextEditor("lexical", {
  format: lexicalFormat,
  load: () => import("./editor"),
})
```

`load` resolves to a component with `ManagerFormInputProps` of `@mostrajs/admin-ui`, as its default export. The CMS passes one input to `FieldInputsProvider`, under `richtext`. That input finds the editor by the field's name for it, loads it when the field first shows, and hands it `editorSettings` in `config.settings`. The CMS's own input gets the editor's name and `editorSettings` in its `config.settings`, and passes on the second alone.

### A missing editor in the Admin

A config can name an editor whose plugin is not in `plugins`. The Admin then has no `format` for the field:

| Function | Without a `format` |
|---|---|
| `isFilled` | A value other than `null`, an empty text and an empty list counts as filled |
| `buildValueSchema` | Accepts any value, and the server checks the content when the document is saved |
| `formatFieldValue` | Returns the dash of an empty value |

On the server every `richtext` field has a `format`, so these cases are the Admin's only.

### Entries of `@mostrajs/rich-text-lexical`

| Entry | Exports | Read by |
|---|---|---|
| `.` | `lexicalEditor`, the feature factories, `findFeature`, the types | The host's config |
| `./shared` | What `@mostrajs/cms/shared/rich-text` exports today | A storefront |
| `./shared/renderers/react` | `RichText` and its types | A React storefront |
| `./admin` | The Admin bundle | Medusa |

### Dependencies

- `@mostrajs/cms` is a required peer, as `workspace:^`. The renderers import the link checks from `@mostrajs/cms/shared`, so a storefront needs the CMS too, and gets it by the peer. This is an exception to the rule in the root `AGENTS.md` that every peer is optional. The CMS's own peers stay optional, so Medusa does not come with it.
- Yarn writes the range when it publishes, such as `^0.7.0`, so the range never includes a CMS without the contract. Below 1.0 each minor of the CMS leaves the range, and Changesets then releases a patch of the editor's package with a new one (`@changesets/assemble-release-plan` 7.0.0, `dist/index.mjs`). A patch of the CMS stays in the range and releases nothing.
- `dependencies`: the nine Lexical packages and `@mostrajs/admin-ui` as `workspace:^`. The other peers are those of `@mostrajs/admin-ui`, optional.
- The package has the CMS as a dev dependency. The CMS does not have the package, because the two would depend on each other and `yarn workspaces foreach --topological-dev` needs an order. The browser tests of the CMS get it from the root's `devDependencies`.

### Builds during development

The editor's package reads the built files of the CMS, not its source. The CMS's test app reads the built files of the editor. So a check needs builds, in the order `@mostrajs/admin-ui`, `@mostrajs/cms`, `@mostrajs/rich-text-lexical`:

- **Without `yarn dev`**, such as after a fresh clone and in CI, `yarn build` at the root builds all three in this order.
- **Beside `yarn dev`**, which writes the JavaScript but no types, a new script `yarn build:types` at the root builds `@mostrajs/admin-ui` and then writes the declarations of the two plugins. It runs `tsc -p tsconfig.json --emitDeclarationOnly` in each, so it does not cut the link to the source of the Admin, as `yarn build` does.

The declarations of the CMS never need the editor, because its `tsconfig.json` leaves out the test app. So the order has no loop.

### What changes in the exports of `@mostrajs/cms`

- **Removed:** `./shared/rich-text`, `./shared/rich-text/renderers/react`, and from the root the feature factories, `findFeature`, `RichTextConfig` and the other types of rich text.
- **Added:** the types above, `defineRichTextEditor`, and in `./shared` what the format needs: `validateLinkPolicy`, `hasControlCharacters`, `CONTROL_CHARACTERS_MESSAGE`, and `formatWordList`.
- **Changed:** a `richtext` field in `GET /admin/cms/collections` has `editor` and `editorSettings` in place of `features`.
- The store routes and the tables do not change.

### Texts

The plugin registers its texts under `manager-form-fields`, with the key `richText`, as today. Medusa merges the resources of every extension, so a host's own texts still apply. The texts for loading, a failed load and a missing editor are the CMS's.

## Performance and Cache

The format loads with the Admin and has no Lexical. The editor and Lexical load in a chunk of their own when a field first shows, as today.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A `richtext` field and no editor in the config | Medusa stops with a message that names the field | Unit test of the registry |
| The editor is in the config, and its plugin is not in `plugins` | The field shows a message and keeps its value, and the rest of the document can be saved. The server checks saves | Unit tests of the function that finds an editor, and of `isFilled`, `buildValueSchema` and `formatFieldValue` without a `format`. A check in the host |
| A document in the format of another editor | A read gives what `parse` returns. A save is refused with the message of `findError` | Unit test with the test editor |
| Two fields with two editors | Each has its own checks and input | Unit test of the registry with two test editors |
| `prepareSettings` throws | A config error with the field's place | Unit test |
| The editor's chunk fails to load | The message in place of the editor, and the value stays | The error boundary, as today |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A plugin's Admin code does not register before a form opens | high | Admin | P1.6 checks it before the release. The fallback is a line in the host's `cell-renderers.tsx` | - |
| A host upgrades and Medusa does not start | high | Hosts with rich text | The changeset is called breaking and shows the code before and after. The message says what to install | A failed deploy for a host that skips the notes |
| The contract fits only Lexical | medium | A second editor | The CMS's own tests run on a small test editor with another format | Known once a second editor is built |
| An editor changes on a field with documents | medium | Content | The docs say that the documents need a conversion first | The host writes it |
| The CMS and the editor have versions that do not fit | medium | Hosts | The range of the peer, for which the package manager shows a warning | A host that ignores the warning |

**Rollout:** one PR and one release. `@mostrajs/cms` gets a minor called breaking, and `@mostrajs/rich-text-lexical` its first version. A docs PR rewrites the pages of `docs/rich-text/`, and a PR in `mostrajs/skills` follows the contract. No migration.

**Rollback:** a host returns to the earlier CMS and its config. The documents work with either version.

## Dependencies

- [sub-admin-ui](../media/ended/2026-12-25-sub-admin-ui.md), for `FieldInputsProvider` and the package's inputs.
- It goes before `sub-rich-text-blocks`, whose feature then is part of the Lexical package and imports the CMS's field configs.

## Out of Scope

- A second editor, and a conversion between two formats.
- An editor in a form without the CMS (R5).
- New features of the present editor.

## Acceptance Criteria

- [ ] `packages/cms/` names no Lexical package in its `src/` or its `package.json`, the messages and examples included (user, 2026-12-26). Only its test app uses one.
- [x] The CMS's unit tests pass with a test editor whose format is not Lexical's.
- [x] `yarn test:admin` passes with `lexicalEditor()` in the test app, with no change to what a scenario expects.
- [ ] A storefront built from the tarballs renders a document, with no Lexical in its bundle.
- [x] A document saved before the change saves and renders the same.

## Phasing

### Phase 1 - The contract and the package

**Goal:** the CMS reads and draws rich text through the contract and has no Lexical, and the editor is in `packages/rich-text-lexical/`.

**Prerequisites:** `sub-admin-ui` done

**Exit gate:** the gate and `yarn test:admin` pass, and so do the user's checks of P1.6.

The CMS does not compile between P1.1 and P1.5, as the code of the editor has moved out of it. So the steps share one branch, and the gate runs at the end of P1.5.

## Implementation Plan

### Phase 1

1. **P1.1 - The contract on the server**
   - **Outcome:** the registry, the checks, the reads and the writes use a field's `format`.
   - **Areas:** `packages/cms/src/lib/config/`, `lib/field/`, `lib/document/`, `lib/registry/`, `lib/index.ts`, `workflows/cms/`, `src/shared/`
   - **Changes:** the types, `editor` in place of `richText` and of a field's `features`, and `editor`, `editorSettings` and `format` on a field. The new step of R13. The step that lists the collections leaves `format` out of the fields of collections and blocks. The exports of the root and of `./shared`.
   - **Verification:** the typecheck shows no error in the files of this step. The unit tests come with P1.4.
   - **Verified:** 2026-12-25, by `tsc -p tsconfig.json` and ESLint. The unit tests of `lib/`, `workflows/`, `modules/` and `api/` also ran with a temporary editor in the test config. 11 of 221 suites failed, each on the old contract, and P1.4 rewrites them.
2. **P1.2 - The contract in the Admin**
   - **Outcome:** the Admin finds the format and the editor by the name a field gives.
   - **Areas:** `packages/cms/src/admin-extensions/`, `src/admin/hooks/`, `document-form-provider.tsx`, `src/admin/cms/common/field/`, `src/admin/cms/common/rich-text-input/`, `src/admin/i18n/`
   - **Changes:** `defineRichTextEditor`, the format put on the fields of collections and blocks after their texts are translated, the input for `FieldInputsProvider`, and the messages of R12 in both languages. `formatFieldValue` takes the field in place of its kind.
   - **Verification:** the Admin typecheck shows no error in the files of this step.
   - **Verified:** 2026-12-25, by both typechecks of the CMS, which show no error in its Admin, and ESLint. The unit tests of the registration, of the format on the fields, of `buildFieldConfig` and of `formatFieldValue` are written and pass. 9 of 42 suites of the Admin fail, each on the shared test config without an editor, which P1.4 changes. No browser has shown the input yet, as the CMS builds only after P1.5.
3. **P1.3 - The package**
   - **Outcome:** `packages/rich-text-lexical/` builds as a Medusa plugin and has the format, the checks of the features, the editor, its texts and the renderer.
   - **Areas:** `packages/rich-text-lexical/`, the root `package.json`
   - **Changes:** the manifest with the version `0.0.1`, the configs, `lexicalEditor`, `lexicalFormat`, `cell-renderers.tsx`, and the imports from `@mostrajs/cms/shared`. ESLint refuses React and Medusa in `src/shared/`, and Lexical outside `src/admin/editor/`. The user runs `yarn install`.
   - **Verification:** a unit test that the entry `./shared` loads no Lexical, and a test that both languages have the same keys. The manifest in the tarball has a version in place of `workspace:^`, in `peerDependencies` too.
   - **Verified:** 2026-12-25, by both typechecks, ESLint, the unit tests (34 suites) and `yarn pack:check` of the package, and by its build. The built entries `.`, `./shared` and `./shared/renderers/react` load no Lexical and no Medusa, and in the Admin bundle only the chunk of the editor imports Lexical. The tarball has versions in place of `workspace:^`. No host has loaded the plugin yet, which P1.6 checks.
4. **P1.4 - The tests**
   - **Outcome:** the CMS's unit tests run on a test editor whose format is not Lexical's, and its test app on `lexicalEditor()`.
   - **Areas:** the unit tests of `packages/cms/`, `packages/cms/medusa-config.ts`, `packages/cms/integration-tests/`
   - **Changes:** the editor is a parameter of the shared test configs, as the unit tests and the test app both use them. Unit tests of the registry, `buildValueSchema`, `isFilled`, `formatFieldValue`, the reads, the translations, the new step, the registration in the Admin and the cases without a `format`.
   - **Verification:** `yarn test:unit`. The HTTP tests of documents and of the collections route, run by hand.
   - **Verified:** 2026-12-25, by the unit tests of the three packages (277 suites in the CMS), both typechecks of the CMS and ESLint. The test editor stores a list of lines, and the unit tests of Lexical's features are in its package alone. The config of the test app loads with `lexicalEditor()`, and the registry builds from it. The HTTP tests ran on 2026-12-26 and pass: the collections route (16), the documents of the Admin (123) and of the Store (83), and their translations (23).
5. **P1.5 - The CMS without Lexical, and the documents**
   - **Outcome:** the CMS has no Lexical, `src/admin/components/` is gone, and the PR is ready to merge.
   - **Areas:** `packages/cms/package.json`, `eslint.config.ts` and the Jest config of the CMS, `packages/cms/integration-tests/admin/app/build-vite-config.ts`, `.github/`, `.changeset/`, the `AGENTS.md` and `README.md` files, `CONTRIBUTING.md`, npm, the docs PR and the skills PR
   - **Changes:** Vite prepares Lexical and `@mostrajs/cms/admin-extensions` at the start. CI runs `yarn build` before the gate in place of `yarn build:admin-ui`. `build:types` is a script of both plugins and of the root. The root has no `yarn dev` since 2026-12-26: it runs in the folder of each package that changes, as in Medusa's own repository. The root `AGENTS.md` gets the exception for the peer. The changeset is called breaking and shows the config and the imports before and after. The maintainer publishes the placeholder `0.0.1` before the merge, as `SDLC.md`, "The first version", says.
   - **Verification:** the gate, `yarn build`, `yarn pack:check`, `yarn lessons:check` and the whole `yarn test:admin`.
   - **Verified:** 2026-12-26, for the code: lint, both typechecks, the format and the unit tests of the CMS (277 suites), `yarn build`, `yarn pack:check` and the whole `yarn test:admin` (62 tests). The built CMS imports no Lexical. With the documents and the changesets written, the gate passed at the root for the three packages, and `yarn build:types` ran. The release text of both changesets builds.
6. **P1.6 - The check in a host and a storefront**
   - **Outcome:** the packages work linked and installed, and the plugin's `src/admin/cell-renderers.tsx` registers the editor before a form opens.
   - **Areas:** a pnpm host and its storefront
   - **Changes:** none in the repository, but a lesson that records the result of the registration. If it fails, this spec takes the fallback.
   - **Verification:** by the user, under `yarn dev` and with the tarballs. A CMS page opened by its address shows the editor. A document saved before the change opens and saves, a page without rich text loads no Lexical, a missing editor stops Medusa with the message, and the storefront renders the document.
   - **Verified:** 2026-12-26, by the user, in a pnpm host with the output of `yarn build` published to yalc and installed by `pnpm install`. A page opened by its address and reloaded shows the editor, so the registration needs no fallback. A document saved before the change opens and saves, the Markdown view works, and the storefront renders the text. The host's typecheck and unit tests pass with the new imports. Not checked: `yarn dev` in the host, the tarballs, the network requests of a page without rich text, and Medusa's start without an editor.

## Short Tracker

- `done` - Phase 1 / P1.1
- `done` - Phase 1 / P1.2
- `done` - Phase 1 / P1.3
- `done` - Phase 1 / P1.4
- `in progress` - Phase 1 / P1.5: the code and the documents of this PR are done. Left: the docs PR from `docs/feat-rich-text-lexical`, the skills PR, and the placeholder `0.0.1` on npm
- `in progress` - Phase 1 / P1.6: the editor and the storefront work in a linked host. Left: `yarn dev` in the host, the tarballs, a page without rich text, and the start without an editor
