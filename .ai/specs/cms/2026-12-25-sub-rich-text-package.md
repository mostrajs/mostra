# Rich Text Editor Packages

**Date:** 2026-12-25
**Status:** review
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
- **R6. The editor is set on the config, and a field may set its own (proposal).** Both use the key `editor`, which takes the place of `features`. Fields with different editors can then be in one project.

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
- `@medusajs/admin-vite-plugin` 2.22.7, `dist/index.js` - a plugin's bundle has its routes, widgets and `src/admin/i18n/index`, and leaves `cell-renderers` empty (`generateVirtualCellRendererModule`). A host registers its code in `cell-renderers.tsx`, which a plugin cannot do.
- **Inference:** a plugin's `src/admin/i18n/index.ts` loads when the Admin starts, so an import in it registers the editor before a form opens. P1.1 checks it first.
- `packages/cms/package.json` - the entries `./shared/rich-text` and `./shared/rich-text/renderers/react`. The package root exports the 17 feature factories, `findFeature` and the types.

## Target Behavior

- With `lexicalEditor()` in the config, the editor, the checks and the rendered output are the same as today.
- Medusa does not start when a `richtext` field has no editor. The message names the field and says what to install and set.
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
    ├── editor/           the field and the editor, from richtext-field/
    ├── i18n/             the texts under `richText`, and the import that registers the editor
    └── register-editor.ts
```

How the parts meet:

1. The host's config calls `lexicalEditor(options)`, which returns the editor's name, its format and the function that resolves its options.
2. The registry resolves the options of each `richtext` field when Medusa starts. The field gets `editor`, the name, and `editorSettings`, plain JSON. On the server it also gets `format`, the functions.
3. `GET /admin/cms/collections` leaves `format` out.
4. The Admin finds the format under the name in `editor`, and puts it back on the fields in the hook that reads the collections, where their texts are translated today. The checks then run by the same code on both sides.
5. A form draws the input that is registered under the same name.

### Alternatives Considered

- **A library, with a line of registration in the host's Admin:** one more step, and a host that misses it sees no editor. It is the fallback if P1.1 fails.
- **The name of a package in the config, which the CMS imports:** the config would lose its types, and the browser cannot import by a name from a config.

## Contracts

### The config

```ts
import { lexicalEditor, HeadingFeature } from "@mostrajs/rich-text-lexical"

defineConfig({
  richText: { editor: lexicalEditor() },
  // on a field, optional
  // editor: lexicalEditor({ features: ({ rootFeatures }) => [...rootFeatures, HeadingFeature()] })
})
```

```ts
// medusa-config.ts
plugins: ["@mostrajs/cms", "@mostrajs/rich-text-lexical"]
```

- `richText.features` and a field's `features` are gone. The same options go to `lexicalEditor({ features })`, with `defaultFeatures` and `rootFeatures` as today.
- `rootFeatures` are the features of the config's editor. When a field's editor has another name, or the config has none, they are the default ones.

### What an editor gives the server

`@mostrajs/cms` exports these types:

```ts
export type RichTextFormat<TSettings = unknown> = {
  /** Reads a stored text or an object as a document, or `null`. */
  parse: (value: unknown) => object | null
  isDocument: (value: unknown) => boolean
  isEmpty: (document: object) => boolean
  /** The message of the first error, or `undefined`. */
  findError: (document: unknown, settings: TSettings) => string | undefined
  formatPlainText: (document: object) => string
}

export type RichTextEditor<TSettings = unknown> = {
  /** The name the Admin registers the editor under, such as `lexical`. */
  name: string
  format: RichTextFormat<TSettings>
  /** Resolves the options to plain JSON. Throws an `Error` with a message for the developer. */
  prepareSettings: (input: { rootSettings?: TSettings }) => TSettings
}
```

The CMS adds the place, such as the field, to a message `prepareSettings` throws, and turns it into a config error. The functions of a format are pure, and they never throw on a value they cannot read.

### What an editor gives the Admin

`@mostrajs/cms/admin-extensions` gets `defineRichTextEditor`, and the store on `globalThis` a map for it:

```ts
defineRichTextEditor("lexical", {
  format: lexicalFormat,
  load: () => import("./editor/richtext-field"),
})
```

`load` resolves to a component with `ManagerFormInputProps` of `@mostrajs/admin-ui`, as its default export. The CMS passes one input to `FieldInputsProvider`, under `richtext`. That input finds the editor by the field's name for it, loads it when the field first shows, and hands it `editorSettings` in `config.settings`.

### Entries of `@mostrajs/rich-text-lexical`

| Entry | Exports | Read by |
|---|---|---|
| `.` | `lexicalEditor`, the feature factories, `findFeature`, the types | The host's config |
| `./shared` | What `@mostrajs/cms/shared/rich-text` exports today | A storefront |
| `./shared/renderers/react` | `RichText` and its types | A React storefront |
| `./admin` | The Admin bundle | Medusa |

### Dependencies

- `@mostrajs/cms` is a required peer, with the range `>=0.6.0 <1.0.0`. The renderers import the link checks from `@mostrajs/cms/shared`, so a storefront needs the CMS too, and gets it by the peer. This is an exception to the rule in the root `AGENTS.md` that every peer is optional. The CMS's own peers stay optional, so Medusa does not come with it.
- The range is written by hand and is wide, because Changesets releases a major version of a package whose peer leaves its range. A change of the contract raises the lower bound.
- `dependencies`: the nine Lexical packages and `@mostrajs/admin-ui` as `workspace:^`. The other peers are those of `@mostrajs/admin-ui`, optional.
- The package has the CMS as a dev dependency. The CMS does not have the package, because the two would depend on each other and `yarn workspaces foreach --topological-dev` needs an order. The browser tests of the CMS get it from the root's `devDependencies`.

### What changes in the exports of `@mostrajs/cms`

- **Removed:** `./shared/rich-text`, `./shared/rich-text/renderers/react`, and from the root the feature factories, `findFeature` and the types of rich text.
- **Added:** the two types above, `defineRichTextEditor`, and in `./shared` what the format needs: `validateLinkPolicy`, `hasControlCharacters` with its message, and `formatWordList`.
- **Changed:** a `richtext` field in `GET /admin/cms/collections` has `editor` and `editorSettings` in place of `features`.
- The store routes and the tables do not change.

### Texts

The plugin registers its texts under `manager-form-fields`, with the key `richText`, as today. Medusa merges the resources of every extension, so a host's own texts still apply. The text for a missing editor is the CMS's.

## Performance and Cache

The format loads with the Admin and has no Lexical. The editor and Lexical load in a chunk of their own when a field first shows, as today.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A `richtext` field and no editor in the config | Medusa stops with a message that names the field | Unit test of the registry |
| The editor is in the config, and its plugin is not in `plugins` | The field shows a message and keeps its value. The server checks saves | Unit test of the function that finds an editor, and a check in the host |
| A document in the format of another editor | A read gives what `parse` returns. A save is refused with the message of `findError` | Unit test with the test editor |
| Two fields with two editors | Each has its own checks and input | Unit test of the registry with two test editors |
| `prepareSettings` throws | A config error with the field's place | Unit test |
| The editor's chunk fails to load | The message in place of the editor, and the value stays | The error boundary, as today |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A plugin's Admin code does not register before a form opens | high | Admin | P1.1 checks it before anything else. The fallback is a line in the host's `cell-renderers.tsx` | - |
| A host upgrades and Medusa does not start | high | Hosts with rich text | The changeset is called breaking and shows the code before and after. The message says what to install | A failed deploy for a host that skips the notes |
| The contract fits only Lexical | medium | A second editor | The CMS's own tests run on a small test editor with another format | Known once a second editor is built |
| An editor changes on a field with documents | medium | Content | The docs say that the documents need a conversion first | The host writes it |
| The CMS and the editor have versions that do not fit | medium | Hosts | The range of the peer | - |

**Rollout:** one PR and one release with both phases. `@mostrajs/cms` gets a minor called breaking, and `@mostrajs/rich-text-lexical` its first version. A docs PR rewrites the pages of `docs/rich-text/`, and a PR in `mostrajs/skills` follows the contract. No migration.

**Rollback:** a host returns to the earlier CMS and its config. The documents work with either version.

## Dependencies

- [sub-admin-ui](../media/ended/2026-12-25-sub-admin-ui.md), for `FieldInputsProvider` and the package's inputs.
- It goes before `sub-rich-text-blocks`, whose feature then is part of the Lexical package and imports the CMS's field configs.

## Out of Scope

- A second editor, and a conversion between two formats.
- An editor in a form without the CMS (R5).
- New features of the present editor.

## Acceptance Criteria

- [ ] `packages/cms/` names no Lexical package in its code or its `package.json`, but for the message that says what to install.
- [ ] The CMS's unit tests pass with a test editor whose format is not Lexical's.
- [ ] `yarn test:admin` passes with `lexicalEditor()` in the test app, with no change to what a scenario expects.
- [ ] A storefront built from the tarballs renders a document, with no Lexical in its bundle.
- [ ] A document saved before the change saves and renders the same.

## Phasing

### Phase 1 - The contract in the CMS

**Goal:** the CMS reads and draws rich text through the contract, and today's editor fulfils it from inside the CMS.

**Prerequisites:** `sub-admin-ui` done

**Exit gate:** the gate and `yarn test:admin` pass.

### Phase 2 - The editor's package

**Goal:** the editor is in `packages/rich-text-lexical/`, and the CMS has no Lexical.

**Prerequisites:** Phase 1

**Exit gate:** the gate and `yarn test:admin` pass, and so do the user's checks of P2.3.

## Implementation Plan

### Phase 1

1. **P1.1 - The probe of the registration**
   - **Outcome:** it is known whether a plugin's `src/admin/i18n/index.ts` runs its imports when the Admin starts, from its source and from its bundle.
   - **Areas:** a plugin in the scratchpad, linked into a host by the user
   - **Changes:** none in the repository. A lesson records the result. If it fails, this spec takes the fallback before P1.2.
   - **Verification:** a name registered there is found on a CMS page opened by its address, in both cases.
2. **P1.2 - The contract on the server**
   - **Outcome:** the registry, the checks, the reads and the writes use a field's `format`.
   - **Areas:** `packages/cms/src/lib/config/`, `lib/field/`, `lib/document/`, `lib/registry/`, `workflows/cms/steps/`, `packages/cms/integration-tests/modules/test-content/cms-config.ts`
   - **Changes:** the types, `editor` in place of `features`, and `editor`, `editorSettings` and `format` on a field. `lexicalEditor` is in `src/shared/rich-text/` for now. The step that lists the collections leaves `format` out.
   - **Verification:** unit tests of the registry, `buildValueSchema`, `isFilled`, the reads and the translations with a test editor. The HTTP tests of documents and of the collections route, run by hand.
3. **P1.3 - The contract in the Admin**
   - **Outcome:** the Admin finds the format and the input by the editor's name.
   - **Areas:** `packages/cms/src/admin-extensions/`, `src/admin/hooks/`, `document-form-provider.tsx`, `src/admin/cms/common/field/`
   - **Changes:** `defineRichTextEditor`, the format put on the fields the Admin reads, the input for `FieldInputsProvider`, and the message for a missing editor in both languages. The CMS registers its own editor for now.
   - **Verification:** unit tests of the registration and of the function that puts the format on the fields, the gate, and the whole `yarn test:admin`.

### Phase 2

1. **P2.1 - The package**
   - **Outcome:** `packages/rich-text-lexical/` builds as a Medusa plugin and has the format, the checks of the features and the renderer.
   - **Areas:** `packages/rich-text-lexical/`, `packages/cms/src/shared/`, `packages/cms/src/lib/field/rich-text/`, the root `package.json`, `.github/`
   - **Changes:** the manifest with the version `0.0.1`, the configs, and `git mv` with the tests. CI builds every package before the gate, as the types of the CMS are needed too. ESLint refuses React and Medusa in `src/shared/`, and Lexical outside `src/admin/editor/`. The user runs `yarn install`.
   - **Verification:** a unit test that the entry `./shared` loads no Lexical, and the gate.
2. **P2.2 - The editor**
   - **Outcome:** the CMS has no Lexical, and `src/admin/components/` is gone.
   - **Areas:** `packages/rich-text-lexical/src/admin/`, `packages/cms/package.json`, `packages/cms/eslint.config.ts`, `packages/cms/medusa-config.ts`, `packages/cms/integration-tests/admin/app/build-vite-config.ts`
   - **Changes:** `git mv` of the field with its 16 test files, the texts and the registration. The test app takes the plugin and `lexicalEditor()`. Vite prepares Lexical and `@mostrajs/cms/admin-extensions` at the start. The user runs `yarn install`.
   - **Verification:** a test that both languages have the same keys, the gate, and the whole `yarn test:admin`.
3. **P2.3 - The check in a host and a storefront**
   - **Outcome:** the packages work linked and installed.
   - **Areas:** a pnpm host and its storefront
   - **Changes:** none in the repository.
   - **Verification:** by the user, under `yarn dev` and with the tarballs. A document saved before the change opens and saves, a page without rich text loads no Lexical, a missing editor stops Medusa with the message, and the storefront renders the document.
4. **P2.4 - The documents and the release**
   - **Outcome:** the PR is ready to merge.
   - **Areas:** the package's `AGENTS.md` and `README.md`, the root `AGENTS.md` with the exception for the peer, `packages/cms/AGENTS.md`, `CONTRIBUTING.md`, `.changeset/`, npm, the docs PR and the skills PR
   - **Changes:** the rules, a changeset called breaking with the config and the imports before and after, and the docs. The maintainer publishes the placeholder `0.0.1` before the merge, as `SDLC.md`, "The first version", says.
   - **Verification:** `yarn build`, `yarn pack:check` and `yarn lessons:check` at the root.

## Short Tracker

- `pending` - Phase 1 / P1.1: waits for the review of this spec
