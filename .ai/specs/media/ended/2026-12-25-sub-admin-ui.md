# Admin UI Package

**Date:** 2026-12-25
**Status:** done
**Task:** MOS-110
**Area:** frontend | tooling
**Related:** [main-spec](../2026-12-06-main-spec.md) (M1, M3), [cms main spec](../../cms/2026-11-04-main-spec.md) (D31), [sub-rich-text-package](../../cms/2026-12-25-sub-rich-text-package.md), [sub-monorepo](../../ended/repository/2026-12-06-sub-monorepo.md)

> Folder: `.ai/specs/media/ended/`
> Filename: `2026-12-25-sub-admin-ui.md`

## TLDR

The CMS's form toolkit, `packages/cms/src/admin/components/`, becomes a package of its own, `@mostrajs/admin-ui`, in `packages/admin-ui/`. The CMS and `@mostrajs/media` then draw their forms and media pickers from the same components. The CMS's screens look and work as before.

The rich text field does not move here. A form adds it through a provider, and [sub-rich-text-package](../../cms/2026-12-25-sub-rich-text-package.md) moves it to the package of its editor.

## Decisions

- **A1. The whole toolkit moves, without rich text (user, 2026-12-25).** The fields, the layout, the blocks field, the media components and the stacked modal, about 4,900 lines. Rejected: only the media components, as the CMS's media field and its other fields would then be in two packages.
- **A2. A regular dependency, with the shared contexts on `globalThis` (user, 2026-12-25).** A host installs nothing extra, and two versions side by side still share one form lock and one media source. Rejected: a peer that the host installs. The root `AGENTS.md` makes every peer optional, so a host that misses it gets no warning and its Admin build fails.
- **A3. The check of a file's MIME type is in `@mostrajs/admin-ui/shared` (user, 2026-12-25).** The picker and the servers of both plugins use the same function. Rejected: a check in each plugin, as that is a copy. No storefront imports this package, so nothing that a storefront needs goes here (user, 2026-12-25).
- **A4. Each rich text editor gets a package of its own, which depends on the CMS (user, 2026-12-25).** The contract and the reasons are in [sub-rich-text-package](../../cms/2026-12-25-sub-rich-text-package.md). The part of it here is `FieldInputsProvider`.

## Problem

- The asset picker is in the first version of `@mostrajs/media` (M3), and it needs the toolkit's media components.
- `@mostrajs/media` works without the CMS (M1), so it cannot import them from `@mostrajs/cms`. The CMS exports none of them either.
- D31 says that the toolkit becomes a package once a second plugin uses it. Media is that plugin.

## Current State and Evidence

The toolkit, without its tests:

| Part of `packages/cms/src/admin/components/` | Lines |
|---|---|
| `manager-form-fields/fields/richtext-field/` | 3,121 |
| `media/` | 1,608 |
| `manager-form-fields/layout/` | 1,172 |
| `manager-form-fields/blocks-field/` | 452 |
| `stacked-modal-shell/` | 46 |
| The rest: the other fields, the inputs, the types | about 1,660 |

- `packages/cms/eslint.config.ts`, `TOOLKIT_BOUNDARY` - the toolkit imports nothing of the CMS's `lib`, `api` or `workflows`. It may import `src/shared/`.
- Outside the rich text field, it imports from `src/shared/` the enums `FieldRequired`, `ColumnPosition`, `LayoutNodeType` and `MediaReference`, the functions `matchesMimeType` and `isPlainObject`, the type `RichTextSettings` and the name of the i18n namespace.
- The CMS's server uses the four enums too, and `src/lib/index.ts` exports them. Checked with the installed `tsc`: a value of an enum fits a union of the same texts, also deep in an object, and compares with it. The other way round, `"always"` does not fit `FieldRequired`. One place in the CMS goes that way: `find-part-scope.ts` hands a part of the toolkit's layout to `listValidationScopes`.
- `packages/cms/src/lib/registry/constants/translation-namespaces.ts` - the server reads the name of the i18n namespace too, to refuse it as a host's own.
- `manager-form-field.tsx` - `FIELD_INPUTS` is a closed map from a type to its input, with `richtext` in it. `field-config.ts` has the key `richText`.
- `document-form-provider.tsx` - gives the CMS's form its `FormLockContext`.
- `packages/cms/src/admin-extensions/registry.ts` - keeps contexts on `globalThis` under a `Symbol.for` key, so every copy of the module uses the same ones.
- `node_modules/@medusajs/admin-bundler/dist/index.js`, `plugin` - a plugin's Admin bundle leaves out its dependencies, and the host resolves them. `createTailwindConfig` scans the dashboard, `@medusajs/ui` and the plugins, and no other package.
- `.github/workflows/ci.yml` - the gate typechecks and tests without a build.
- `packages/cms/docs/translations.md` - tells a host to change the toolkit's texts under the namespace `manager-form-fields`.
- `node_modules/yalc/src/copy.js`, `yalc.js` - the `yalc` command turns `workspace:^` into a version. `medusa plugin:publish` calls yalc's function without that option, so `workspace:^` would stay in the host's copy. `yarn dev` runs the command.
- [a-pushed-build-in-a-pnpm-host-cannot-reach-the-plugin-dependencies](../../../lessons/a-pushed-build-in-a-pnpm-host-cannot-reach-the-plugin-dependencies.md) - after a yalc push, a pnpm host resolves only the packages it lists itself. The CMS's server code imports only `@medusajs/*` today, so it works. With A3 it also imports `@mostrajs/admin-ui/shared`.

## Target Behavior

- Every CMS screen looks and works as before, with the same texts, and a host's own texts under `manager-form-fields` still apply.
- A host that installs `@mostrajs/cms` gets `@mostrajs/admin-ui` with it and changes nothing in its code.
- `@mostrajs/media`, or a host, can build a form with the toolkit without the CMS.
- A field of a type with no input shows a message in its place, and the rest of the form works.

## Proposed Solution

```
packages/admin-ui/
├── package.json  tsconfig*.json  jest.config.js  eslint.config.ts
├── README.md  AGENTS.md  LICENSE
└── src/
    ├── index.ts                 the components and hooks
    ├── manager-form-fields/     moved, without fields/richtext-field/
    ├── media/                   moved
    ├── stacked-modal-shell/     moved
    ├── store/                   the contexts on globalThis
    ├── i18n/                    the texts in English and Polish, and the namespace
    └── shared/                  code without React and Medusa
```

- **It is a library, not a Medusa plugin.** It has no module, no routes and nothing for `medusa-config.ts`.
- **It imports nothing of the CMS or media.** Its ESLint config refuses `@mostrajs/*`, and refuses React and `@medusajs/*` in `src/shared/`.
- **Component names stay**, so the CMS changes its imports and little else.
- **The rule on Tailwind classes applies to it**: only classes the dashboard or `@medusajs/ui` use ([lesson](../../../lessons/the-admin-styles-no-class-only-the-plugin-uses.md)).

## Contracts

### Entries

| Entry | Exports | Loaded by |
|---|---|---|
| `.` | What the indexes of `manager-form-fields/` and `media/` export today, `StackedModalShell`, `ExtensionErrorBoundary`, `useManagerFormFieldsTranslation`, `FieldInputsProvider` and the types `ManagerFormInputProps` and `FormControlAttributes`, which the rich text editor reads | An Admin |
| `./shared` | `matchesMimeType`, `ManagerFormFieldType`, `listLayoutNames`, `pickShownLayout`, `splitFormFieldsBySection`, `isPendingMediaValue`, `buildPendingMediaValue`, `MANAGER_FORM_FIELDS_I18N_NS` and the layout types | An Admin, a server, a unit test |
| `./i18n` | `formFieldsResources`, `{ en, pl }` | An Admin's `i18n/index.ts` |
| `./package.json` | The manifest, which yalc reads | Tools |

The files of `./shared` are in `src/shared/`, and the indexes of `.` export them too. The helpers in `./shared` are those that the CMS's unit-tested `.ts` files import by file today, as the toolkit's index brings the components into a test ([lesson](../../../lessons/a-unit-tested-admin-helper-imports-the-toolkit-from-shared.md)). `matchesMimeType` moves, and the CMS's step `create-cms-media` imports it from here. The name of the namespace is here and not in `./i18n`, as the CMS's registry reads it on the server. `isPlainObject` stays in the CMS, as code of a storefront uses the folder it is in. `upload-pending-media.ts`, its one user in the toolkit, gets a check of its own.

### Build

`tsc` builds twice, to `dist/esm` and `dist/cjs`, as `@medusajs/ui` does. Each entry names the ES module under the condition `module`, which Vite reads, and CommonJS as `default`, which Node.js reads:

```json
"./shared": {
  "types": "./dist/cjs/shared/index.d.ts",
  "module": "./dist/esm/shared/index.js",
  "default": "./dist/cjs/shared/index.js"
}
```

Vite needs the ES module because it does not pre-bundle a package linked from the workspace. Node.js never gets it, because its imports have no file extensions.

### Dependencies

- `@mostrajs/cms` has `"@mostrajs/admin-ui": "workspace:^"` in `dependencies`. Yarn writes the version when it publishes, and the lockfile does not change with a version bump, so `yarn install --immutable` passes after a release PR.
- The package's peers, all optional: `react`, `react-hook-form`, `@medusajs/ui`, `@medusajs/icons` and `@medusajs/dashboard`, in the ranges of the CMS. It has no `dependencies`.
- `react-i18next` and `motion` come with the dashboard and are not declared, as in the CMS.

### An input the form adds

```tsx
<FieldInputsProvider inputs={{ richtext: RichTextField }}>
  {children}
</FieldInputsProvider>
```

- `inputs` is a `Record<string, ComponentType<ManagerFormInputProps>>`. A built-in type cannot be replaced. Of nested providers, the nearest one applies.
- `RICHTEXT` leaves `ManagerFormFieldType`, as the enum has only the built-in types. The CMS names the type with its own `FieldType.RICHTEXT`, in `buildFieldConfig` and in the provider.
- `ManagerFormFieldConfig["type"]` takes a built-in type or any text. The key `settings`, of type `unknown`, takes the place of `richText`: it is what an added input needs, and only that input reads it.
- `ManagerFormField` draws the label, the hint, the length counter and the error of an added input, as it does for its own.
- With no input for a type, the field shows `field.unavailable`, a new text in both languages, and its value stays.

### Texts for the enums

The package types the four values as texts: `"always" | "publish"`, `"main" | "side"`, `"id" | "url"` and the five node types. The types keep the names `FieldRequired` and `MediaReference`. This is an exception to the rule that a closed set is an enum: two enums with the same values do not fit each other, so an enum of the package would refuse the CMS's values. A wrong text still fails the typecheck.

The enums stay in the CMS and stay exported. Where the CMS gets a layout back from the toolkit and reads it with its own functions, it casts the layout to its own type. The layout is the one the CMS gave. ESLint refuses `@mostrajs/admin-ui` in the CMS's `src/shared/`, which a storefront loads. `FieldComponentProps` of `@mostrajs/cms/admin-extensions` takes its type from the toolkit, so a field's `required` becomes `"always" | "publish"` there. A comparison with `FieldRequired.ALWAYS` still compiles. Assigning it to a variable of type `FieldRequired` does not, and the changeset says so.

### Contexts

`FormLockContext`, the context of `MediaFieldsProvider` and the one of `FieldInputsProvider` are created once in a store on `globalThis`, under `Symbol.for("@mostrajs/admin-ui")`. The rules for a change of the store's shape are those in the JSDoc of `admin-extensions/registry.ts`.

### Texts

The namespace `manager-form-fields` stays. Each plugin registers `formFieldsResources` under it in its `src/admin/i18n/index.ts`. Two plugins register the same texts, so the merge changes nothing. The texts under `richText` stay in the CMS until the editor moves, in `packages/cms/src/admin/components/manager-form-fields/i18n/json/`. The CMS registers them under the same namespace, beside `formFieldsResources`.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| Two versions of the package in one Admin | A form's lock and media source reach the fields of both | Unit test: two isolated copies of the store give the same contexts |
| A field of type `richtext` outside `FieldInputsProvider` | The message in place of the input, and the value stays | Unit test of the function that finds an input |
| The CMS and media register the texts, and a host changes one | The host's text shows | Check in the host, P2.2 |
| A pnpm host links the CMS through yalc and does not list `@mostrajs/admin-ui` | Medusa does not start: `Cannot find module '@mostrajs/admin-ui/shared'` | `CONTRIBUTING.md` tells a contributor to link both, in any host, as `0.0.1` on npm is a placeholder. P2.2 checks it |
| CI runs without the package's build | The typecheck of the CMS fails | CI builds the package before the gate, P1.2 |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A built CMS in a pnpm host cannot find the package | high | Every host | P2.2 installs the tarballs in a pnpm host before the release | None once checked |
| Vite prepares a new package late and reloads the Admin during a browser test | medium | `yarn test:admin` | `build-vite-config.ts` adds the package's `dist/esm` to `optimizeDeps.entries` | - |
| A contributor changes the package and forgets to build it | medium | Development | A `dev` script that runs `tsc --watch`, in `CONTRIBUTING.md` | An old build until the next one |
| The PR merges before `0.0.1` is on npm, and the release workflow tries to publish the package without a trusted publisher | medium | Release | The maintainer publishes the placeholder before the merge, P2.3 | - |
| Every export is a public contract | medium | The package | The entries export what the CMS uses, no more. Below 1.0 a breaking change is a minor | - |

**Rollout:** one PR with a changeset for `@mostrajs/admin-ui` and `@mostrajs/cms`. There is no migration and no change of config.

**Rollback:** revert the PR and release the CMS. The npm package stays, deprecated. No data is involved.

## Dependencies

- None. `sub-asset-picker` and [sub-rich-text-package](../../cms/2026-12-25-sub-rich-text-package.md) wait for this sub-spec.

## Out of Scope

- The rich text editor and its package: [sub-rich-text-package](../../cms/2026-12-25-sub-rich-text-package.md).
- The CMS's screens, its documents table and its form shells: [sub-admin-blocks-export](../../cms/2026-11-24-sub-admin-blocks-export.md).
- The asset picker, which is `sub-asset-picker`.
- New components, and changes to how the present ones look or work.

## Acceptance Criteria

- [x] `packages/cms/src/admin/components/` has only the rich text field and its texts.
- [x] `yarn test:admin` passes with no change to a scenario.
- [x] A pnpm host with the two tarballs builds its Admin and saves a document with a media field.
- [x] A host's own text under `manager-form-fields` shows in the Admin.
- [x] The package's lint refuses an import of `@mostrajs/cms`.

## Phasing

### Phase 1 - The CMS uses the package

**Goal:** the toolkit is in `packages/admin-ui/`, and the CMS works as before.

**Prerequisites:** none

**Exit gate:** the gate and `yarn test:admin` pass.

### Phase 2 - The package can be linked and released

**Goal:** a host runs the CMS with the package, linked and installed, and the release is ready.

**Prerequisites:** Phase 1

**Exit gate:** the user's checks of P2.2 pass in a host.

## Implementation Plan

### Phase 1

1. **P1.1 - The toolkit lets go of rich text and of the CMS's enums**
   - **Outcome:** apart from the rich text field, the toolkit imports from `src/shared/` only what moves with it.
   - **Areas:** `packages/cms/src/admin/components/`, `packages/cms/src/admin/cms/common/field/utils/build-field-config.ts`, `document-form-provider.tsx`, `find-part-scope.ts`
   - **Changes:** add `FieldInputsProvider`, `settings` and the message for a type with no input. `RICHTEXT` leaves `ManagerFormFieldType`. Type the four values as texts, with the cast in `find-part-scope.ts`. `upload-pending-media.ts` gets a check of its own in place of `isPlainObject`. `DocumentFormProvider` adds `RichTextField`, and `buildFieldConfig` fills `settings` for it.
   - **Verification:** a unit test of the function that finds an input, the updated test of `buildFieldConfig`, the gate, and `yarn test:admin fields`.
2. **P1.2 - The empty package in the workspace**
   - **Outcome:** `packages/admin-ui/` builds, and CI builds it before the gate.
   - **Areas:** `packages/admin-ui/`, the root `package.json`, `.github/workflows/ci.yml`, `.github/labeler.yml`
   - **Changes:** the manifest with the entries above and the version `0.0.1`, the configs, and the scripts `build`, `dev`, `lint`, `typecheck`, `format:check`, `test:unit` and `pack:check`. A root script `build:admin-ui`, and a CI step that runs it after the install. `@mostrajs/cms` depends on the package. The user runs `yarn install`.
   - **Verification:** `yarn build:admin-ui`, `yarn pack:check` in the package, and the gate.
3. **P1.3 - The move**
   - **Outcome:** the toolkit and its test files are in the package, and the CMS imports it.
   - **Areas:** `packages/admin-ui/src/`, every importer in `packages/cms/src/`, `packages/cms/integration-tests/admin/app/build-vite-config.ts`
   - **Changes:** `git mv` first, in a commit of its own when git loses the renames. Then the entries, the store on `globalThis`, the texts without `richText`, and the imports. `matchesMimeType` moves with its test, and `translation-namespaces.ts` reads the namespace from `./shared`. The rich text field stays at its path and imports the package.
   - **Verification:** `git status --short` shows `R`. A unit test of the store with two isolated copies, a test that both languages have the same keys, the gate, and the whole `yarn test:admin`.

### Phase 2

1. **P2.1 - The rules and the guide**
   - **Outcome:** the repository's documents describe two packages.
   - **Areas:** `packages/admin-ui/AGENTS.md` and `README.md`, the root `AGENTS.md` (Skill Router, "Validation Commands" and structure), `SDLC.md` ("Validation gate"), `packages/cms/AGENTS.md`, `packages/cms/eslint.config.ts`, `CONTRIBUTING.md`, D31 of the cms main spec
   - **Changes:** the package's boundary in its ESLint config, and the toolkit's one leaves the CMS's. The CMS's `src/shared/` refuses `@mostrajs/admin-ui`. `yarn build:admin-ui` runs before the gate, in `SDLC.md` and in the root `AGENTS.md`. In `CONTRIBUTING.md`, `npx yalc publish` takes the place of `npx medusa plugin:publish`, a pnpm host links both packages, and `yarn dev` in the package runs beside the CMS's.
   - **Verification:** an import of `@mostrajs/cms` added for the test fails `yarn lint`, then is removed. The gate passes.
2. **P2.2 - The check in a host**
   - **Outcome:** the package works linked and installed.
   - **Areas:** a pnpm host
   - **Changes:** none in the repository.
   - **Verification:** by the user, twice: under `yarn dev`, and with the tarballs of both packages from `yarn pack`. In each, Medusa starts, a document with a media field and rich text saves, and a text the host changes under `manager-form-fields` shows.
3. **P2.3 - The release**
   - **Outcome:** the PR is ready to merge.
   - **Areas:** `.changeset/`, npm
   - **Changes:** the changeset, with the type of `required`. The maintainer publishes and deprecates `0.0.1` before the merge, and sets the trusted publisher right before the release PR, as `SDLC.md`, "The first version", says. A docs PR changes the path of `en.json` in `packages/cms/docs/translations.md` and the type of `required` in `packages/cms/docs/field-components.md`.
   - **Verification:** `yarn build` and `yarn pack:check` at the root.
   - **Verified:** `@mostrajs/admin-ui` 0.1.0 and `@mostrajs/cms` 0.6.0 are on npm with provenance, and the CMS depends on `^0.1.0` (2026-12-25).

## Short Tracker

- `done` - Phases 1 and 2

## Short Changelog

- 2026-12-25 - Closed with the release of 0.1.0. The type of `required` is in the release notes under the other changes, not as breaking (user).
