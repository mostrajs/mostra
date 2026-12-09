# Ready-made Fields for Medusa Data

**Date:** 2026-12-05
**Status:** active
**Task:** MOS-22
**Area:** admin | backend
**Related:** [main-spec](./2026-11-04-main-spec.md) (D9, D18, D33),
[sub-relations](./2026-11-22-sub-relations.md) (its Q1 and Phase 2),
[sub-admin-extension-registry](./ended/2026-11-12-sub-admin-extension-registry.md),
[sub-admin-field-components](./ended/2026-11-13-sub-admin-field-components.md)

> Folder: `.ai/specs/cms/`
> Filename: `2026-12-05-sub-medusa-fields.md`

## TLDR

The plugin ships two options hooks for Medusa data, `mostra:products` and `mostra:product-categories`.
A host names one in a `combobox` field's config, `options: { hook: "mostra:products" }`, and writes no
Admin code for it. The plugin builds and registers them the way a host does, each hook a file of its
own over `useComboboxData`, registered at the Admin's start. The prefix `mostra:` belongs to the
plugin alone: a host cannot register a hook or a component under it. The config's types, the stored
value and the store API do not change.

## Decisions

From the conversation of 2026-12-06 (user):

- **Q1, the entities:** products and product categories first. Variants, collections, regions, sales
  channels, tags, types and customer groups follow later, as files of the same shape.
- **The prefix, `mostra:`** (user, 2026-12-06): the names belong to the plugin, which knows all of
  them, so the prefix names who ships them, not where the data comes from. `@mostrajs/media` and the
  relation picker can ship their own under the same prefix, and Medusa may one day use `medusa:` for its
  own. The part after the prefix follows Medusa's Admin API path: `/admin/products`,
  `/admin/product-categories`.
- **The words in code and docs** (user, 2026-12-06): the plugin's hooks are built-in hooks
  (`BUILT_IN_OPTIONS_HOOKS`, `defineBuiltInOptionsHook`, "Built-in hooks" in the docs), as React and
  headless CMSs call what they ship. The prefix is `PLUGIN_NAME_PREFIX`, as it covers every name of the
  plugin, a component's too. The site keeps "Ready-made fields" in its marketing text.
- **Q2, the shape:** a reserved hook name on the existing `combobox`, `options: { hook: "mostra:<entity>" }`.
  The type `OptionsHookSource` stays as it is, and `multiple`, `max`, search and pages work as they do
  for a host's hook.
- **How the plugin registers them:** the way a host does (user). The plugin's own Admin extensions sit
  in `src/admin/extensions/`, by kind, each written as a host would write it, and one file registers them
  all at the Admin's start, as a host's `cms-extensions.ts` does.
- **The prefix is the plugin's alone** (user, 2026-12-06): `defineOptionsHook` and `defineFieldComponent`
  refuse a `mostra:` name, so a field that names `mostra:products` always gets the plugin's hook. A host
  that wants a different one copies the plugin's file and registers it under a name of its own.
- **A host can copy an extension** (user): a host copies a file, changes it a little, and registers it
  under its own name. So an extension imports from the plugin only what
  `@mostrajs/cms/admin-extensions` exports, registers nothing itself, and holds its whole logic.
- **No factory yet** (user): each hook is a whole file with its own `useComboboxData` call, so a copied
  file works alone. A factory comes when a third entity repeats the same lines.
- **Q3, a check of the id on the server:** not in this sub-spec. The server checks the value as a text,
  as for any hook (D18, D33). A check that the record exists can come later without a contract change.
- **Q4, the value:** the record's id only, as D9 keeps a commerce entity an id in the store API. A
  source that stores a handle is a later, separate name.
- **Q5, the relation picker:** a separate sub-spec. The picker of `sub-relations` lists CMS documents,
  this one lists Medusa records. Both draw the same combobox, and that picker can follow the same shape.

## Problem

The plugin ships no options hook (`docs/options/index.md`, "Options from a hook"). A host that wants a field of
products or categories writes and registers a hook for each. The first host has
`apps/backend/src/admin/cms/create-product-options.ts`, a factory over `useComboboxData` and
`sdk.admin.product.list`, registered in `cms-extensions.ts` as `products`. Every new host copies it.

## Current State and Evidence

- `src/admin-extensions/registry.ts` - the hooks and components a host registers, one map per kind, by
  name, on `globalThis`, so the plugin's copy of the module and the host's share one store.
  `defineOptionsHook` replaces an earlier registration of a name. `getOptionsHook` reads the map.
- `src/admin-extensions/types/options-hook.ts` - an `OptionsHook` takes the stored value and returns the
  options with the state of the fetch. The result of `useComboboxData` fits it as it is.
- `src/admin/cms/common/utils/build-field-config.ts` (form) and
  `src/admin/cms/common/document-field-value/combobox-value/combobox-value.tsx` (read-only view, tables)
  - the two places that find a field's hook, both through `getOptionsHook(field.options.hook)`. A name no
  one registered falls back to the stored value.
- `src/lib/field/validate-options-hook.ts` - the server's check of a hook source: a non-empty name, and a
  column that is not an enum. It runs for a `combobox` and a `relationship`.
- `src/lib/config/types/field.ts` - `OptionsHookSource` is `{ hook: string }`. A `combobox` takes it as
  `options`, and a `relationship` as its optional `options`.
- `src/admin/lib/client.ts` - the plugin's Admin already has the JS SDK client, `sdk`.
- `@medusajs/dashboard` 2.22.7 exports `useComboboxData` from `@medusajs/dashboard/hooks`, with search,
  pages and the label of the stored value (`defaultValue`, `defaultValueKey`).
- `@medusajs/types`: the Admin product list and the product category list both take `q`
  (`BaseProductCategoryListParams.q`), so both sources search as the editor types.
- First host, `create-product-options.ts`: `useComboboxData` with `queryKey`, `queryFn` calling
  `sdk.admin.product.list({ ...params, fields })`, `getOptions` mapping each product to
  `{ value: product.id, label: product.title }`, `defaultValue` and `defaultValueKey: "id"`. Its params
  type keeps `id` a text, as `useComboboxData` types it, though a field of several values sends a list.
- D9 - a commerce entity stays an id in the store API. D18 - the CMS adds no options route. A
  built-in hook calls Medusa's Admin API from the browser, as a host's hook does, so D18 holds.
- `.ai/specs/references/local/payload-4-beta-7-analysis.md`, 2.4 - Payload keeps a relationship to a
  commerce entity as an id in the store API, as D9 does. It ships no built-in source for commerce data,
  so no common shape exists for this contract. A reserved, namespaced name on the existing hook source
  adds no config key.
- `mostra-docs`, `src/lib/features/constants/features.ts` - `medusa-fields` ("Built-in fields for
  Medusa's data, such as products and categories") is `coming-soon`.

## Target Behavior

- A `combobox` with `options: { hook: "mostra:products" }` lists the store's products by title, stores
  their ids, searches as the editor types and loads the next page on scroll. `multiple` and `max` work as
  for any hook.
- `mostra:product-categories` does the same over product categories, by name.
- The read-only view and the document tables show the product's title or the category's name for a
  stored id.
- A host's `defineOptionsHook` or `defineFieldComponent` with a `mostra:` name registers nothing, and
  the browser's console says why, naming the prefix.
- The server refuses at start a `mostra:` name the plugin does not ship, and a `mostra:` name on a
  `relationship`, whose options must be documents of its `relationTo`.
- The store API answers the stored id, as today.

## Proposed Solution

### Names

`BUILT_IN_OPTIONS_HOOKS` in `src/lib/field/constants/built-in-options-hooks.ts`, a `const` list of
the names the plugin ships: `"mostra:products"`, `"mostra:product-categories"`, and `PLUGIN_NAME_PREFIX`,
`"mostra:"`. The server's check and the Admin's registration read the same list, so a name exists in
both or in neither.

### Server

`validateOptionsHook` adds two checks after the name check:

- a name that starts with `mostra:` and is not in `BUILT_IN_OPTIONS_HOOKS`:
  `<where> names "<name>", which is no built-in hook. The plugin ships: mostra:products, mostra:product-categories`.
- a `mostra:` name on a `relationship`:
  `<where> takes its options from its relationTo collection, so it cannot name a built-in hook`.

A host that registers its own `mostra:` name has to ship it under another name. The prefix belongs to
the plugin, so a typo in a config fails at start, not as an empty field in the Admin.

### Admin

The plugin's own extensions, built on the API of `src/admin-extensions/` as a host's are:

```
src/admin/extensions/
├── register-extensions.ts             registers every extension at the Admin's start
├── options-hooks/
│   ├── use-product-options.ts          mostra:products
│   └── use-product-category-options.ts mostra:product-categories
└── field-components/                   later, a folder per component
```

- `options-hooks/use-product-options.ts` - `useProductOptions: OptionsHook`, one `useComboboxData` call:
  query key `["cms-options", "mostra:products"]`, `queryFn: (params) => sdk.admin.product.list({
  ...params, fields: "id,title" })`, options `{ value: product.id, label: product.title }`,
  `defaultValue: value ?? undefined` and `defaultValueKey: "id"`. The params type keeps `id` a text, as
  `useComboboxData` types it, and says in a comment that a field of several values sends a list.
- `options-hooks/use-product-category-options.ts` - the same over `sdk.admin.productCategory.list`,
  `fields: "id,name"`, label `name`.
- `register-extensions.ts` - registers each hook under its name in `BUILT_IN_OPTIONS_HOOKS` through
  `defineBuiltInOptionsHook`, once, when the module loads. The CMS's root page,
  `src/admin/routes/cms/page.tsx`, imports it. Medusa imports every route page of a plugin statically
  when the Admin starts (`@medusajs/admin-vite-plugin`, `generateImports`), so the hooks exist before
  any form or table looks one up, and `build-field-config.ts`, which has unit tests, loads neither the
  dashboard nor the SDK.
- `src/admin-extensions/registry.ts`:
  - `defineOptionsHook` and `defineFieldComponent` refuse a name that starts with
    `PLUGIN_NAME_PREFIX`. They register nothing and log
    `[cms] "<name>" is not registered: names starting with "mostra:" belong to the plugin. Register your
    own under a name of your own.` through `LOG_PREFIX`. A log, not a throw, as a throw would stop the
    host's extension module and lose the registrations after it.
  - `defineBuiltInOptionsHook(name, hook)` sets a `mostra:` name. It is not exported from
    `@mostrajs/cms/admin-extensions`, so only the plugin's Admin calls it.

An extension imports from the plugin only the entry `src/admin-extensions/index.ts`, the code
`@mostrajs/cms/admin-extensions` exports, and the Admin's SDK client `src/admin/lib/client.ts`, as a host
has its own. A rule in `eslint.config.ts` for `src/admin/extensions/**` refuses any other import of the
plugin's own code, `register-extensions.ts` and the registry excepted. A host that copies a file changes
the first import to `@mostrajs/cms/admin-extensions` and points the SDK import at its own client.

### Alternatives Considered

- **A new field type, `{ type: "medusa", entity: "product" }`:** a new config key and type, which
  repeats `multiple`, `max`, search and pages the `combobox` already has.
- **A new source beside `hook`, `options: { medusa: "product" }`:** a second source type the server, the
  form and the read-only view each learn. A hook name reuses the one path every view already takes.
- **A factory over `useComboboxData`, as the first host's `createProductOptions`:** the two hooks
  differ in their list, fields and label only, but a copied hook would need the factory too. The user
  chose whole files until a third entity.
- **A resolver in the plugin's Admin that answers `mostra:` names before the registry:** the user chose
  the host's way, through the registry, so the built-in hooks and a host's take one path.
- **A host may replace a `mostra:` hook:** the first draft. The user reserved the prefix for the plugin,
  so a name the config gives always means the plugin's hook, and a host's variant has a name of its own.

## Data Model and Persistence

No change. The column stays a text, or an array of texts with `multiple`, holding ids.

## Contracts

- **Config:** additive. `options: { hook: "mostra:products" }` and `"mostra:product-categories"` are new
  values of an existing key. A `mostra:` name the plugin does not ship, or one on a `relationship`, is
  refused at start. Before this change, such a name was a host's own hook name. No published host uses
  one, as the first host's names are `products` and `pages`.
- **`@mostrajs/cms/admin-extensions`:** no new export. `defineOptionsHook` and `defineFieldComponent`
  refuse a `mostra:` name, which no host uses today. `defineBuiltInOptionsHook` is internal.
- **Store and Admin routes:** unchanged.
- **Version:** a patch, per `packages/cms/AGENTS.md`, "Plugin Contract", below 1.0.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A stored id whose product was deleted | The field shows the id as stored, as a host's hook does when its fetch finds nothing | Walkthrough |
| The editor's role cannot list products | `useComboboxData` reports an error, and the field shows the dashboard's error state | Walkthrough, if a restricted role exists |
| A host calls `defineOptionsHook("mostra:products", ...)`, before or after the plugin's module loads | Nothing is registered, the console names the prefix, and the field keeps the plugin's hook | Unit test of the registry |
| A host calls `defineFieldComponent("mostra:picker", ...)` | Nothing is registered, and the console names the prefix | Unit test of the registry |
| A typo, `mostra:product` | Medusa does not start, and the error lists the shipped names | Unit test of `validateOptionsHook` |
| `mostra:products` on a `relationship` | Medusa does not start | Unit test |
| A field of several products | `useComboboxData` sends the stored ids as a list under `id`, and the labels show | Walkthrough with `multiple` |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A later Medusa changes `useComboboxData` or the list params | medium | admin | The hooks follow the first host's, which runs on 2.22.7. The Medusa bump rule runs the host's walkthrough | A break shows in the Admin, not at build |
| A host already uses a name starting with `mostra:` | low | backend | Refused at start with the list of shipped names | The host renames its hook |

**Rollout:** a patch release. The first host may keep its `products` hook or switch to
`mostra:products`, which the walkthrough checks.

**Rollback:** remove the names from the list and the registration. A config that names one then fails
at start, so a host reverts its config with the plugin.

## Dependencies

- None in the plugin. `mostra-docs` moves `medusa-fields` from `coming-soon` to available once the
  release is out.

## Acceptance Criteria

- [ ] A `combobox` with `mostra:products` or `mostra:product-categories` lists, searches and pages the
      records in the Admin, stores ids, and shows labels in the form, the read-only view and the table.
- [ ] A host's `defineOptionsHook` or `defineFieldComponent` with a `mostra:` name registers nothing,
      and the console says why.
- [ ] An unknown `mostra:` name and a `mostra:` name on a `relationship` stop Medusa at start.
- [ ] `docs/options/hooks.md` documents the built-in hooks, and D18 in the main spec says the plugin now ships
      two.
- [ ] The gate passes, and a patch changeset describes the feature.

## Phasing

### Phase 1 - Products and product categories

**Goal:** a host picks products or categories in a field with no Admin code.

**Prerequisites:** None.

**Exit gate:** the gate passes, and the user's walkthrough in the first host shows both sources in a
form and a table, with `multiple` on one.

## Implementation Plan

### Phase 1

1. **P1.1 - The names and the server's check**
   - **Outcome:** the shipped names in one list, and the config check that refuses an unknown `medusa:`
     name and a `mostra:` name on a `relationship`.
   - **Areas:** `src/lib/field/constants/built-in-options-hooks.ts`, `src/lib/field/validate-options-hook.ts`.
   - **Changes:** as "Names" and "Server" describe.
   - **Verification:** unit tests beside the existing hook checks in
     `src/lib/registry/__tests__/prepare-registry.unit.spec.ts`, for both refusals and for a shipped name,
     then `yarn test:unit` and `yarn typecheck`.
   - **Verified:** typecheck, admin typecheck, lint, format check and unit tests pass (2026-12-06).

2. **P1.2 - The prefix in the registry**
   - **Outcome:** a host cannot register a `mostra:` name, and the plugin can.
   - **Areas:** `src/admin-extensions/registry.ts`, `src/admin-extensions/__tests__/registry.unit.spec.ts`.
   - **Changes:** the refusal in `defineOptionsHook` and `defineFieldComponent`, and
     `defineBuiltInOptionsHook` beside them, not exported from the entry's `index.ts`.
   - **Verification:** unit tests: a host's `mostra:` hook and component are refused and logged, in
     either order against the plugin's, and a host's own name still registers.
   - **Verified:** typecheck, admin typecheck, lint, format check and unit tests pass (2026-12-06).

3. **P1.3 - The two hooks**
   - **Outcome:** `mostra:products` and `mostra:product-categories` registered at the Admin's start, and
     found by the form and the read-only view.
   - **Areas:** `src/admin/extensions/`, `src/admin/routes/cms/page.tsx`, `eslint.config.ts`.
   - **Changes:** as "Admin" describes, by `codee-medusa-admin-dashboard` for the folder's layout, and
     the lint rule on the extensions' imports.
   - **Verification:** a unit test that the registration sets both names, a lint run
     that refuses a deep import placed in an extension on purpose and then removed, then
     `yarn typecheck:admin`, `yarn lint` and `yarn format:check`.
   - **Verified:** typecheck, admin typecheck, lint, format check and unit tests pass. The lint rule
     refused a deep import put in a hook on purpose (2026-12-06).

4. **P1.4 - Docs and changeset**
   - **Outcome:** a host finds the built-in hooks, and the release note names them.
   - **Areas:** `docs/options/hooks.md`, `docs/options/index.md`, D18 in `2026-11-04-main-spec.md`, `.changeset/`.
   - **Changes:** a section "Built-in hooks" of the page "Options hooks", with both names, what each stores and shows, the
     prefix that belongs to the plugin, how a host copies a hook under its own name, and the refused names. D18 says the plugin ships these two and still
     adds no route. A patch changeset, written when the PR is about to open.
   - **Verification:** every link resolves, and `yarn changeset status` lists `@mostrajs/cms` as a patch.
   - **Verified:** the page and D18 are written (2026-12-06). The changeset is written when the PR opens.

5. **P1.5 - Walkthrough in the first host**
   - **Outcome:** the feature works in a real Admin.
   - **Areas:** the first host's `apps/backend/src/cms/config.ts`, through yalc.
   - **Changes:** the user points one field at `mostra:products` with `multiple`, and one at
     `mostra:product-categories`.
   - **Verification:** the user's walkthrough: search, the next page, a stored value's label after a
     reload, the table's column, and Medusa refusing `mostra:product`.
   - **Verified:** in the demo project, in place of the first host (user). Its three fields of products
     and categories moved from the demo's own hooks to `mostra:products` and `mostra:product-categories`,
     and the demo's two copies of them were removed. The user picked products on a product page and in a
     featured products block, and categories in a category tiles block, with their labels after a reload.
     The demo's config test passes on the pushed build. Not walked through: Medusa refusing
     `mostra:product` at start, which the unit tests cover (user, 2026-12-06).

## Short Tracker

- `done` - P1.1 to P1.5
- `pending` - Phase 1 exit gate: PR #42 merged and released
- `pending` - after the release: the docs site lists `docs/options/hooks.md` in its `meta.json`

## Short Changelog

- 2026-12-06 - P1.5 runs in the demo project in place of the first host (user).
- 2026-12-06 - The built-in hooks leave `docs/options/index.md` for a page of their own, so the site's
  sidebar names them. The page becomes "Options hooks", `docs/options/hooks.md`, a child of "Select and
  combobox", with the sections on writing a hook and the hooks' server checks and errors.
  `docs/options/index.md` keeps the listed options, their server checks and their config errors (user).

