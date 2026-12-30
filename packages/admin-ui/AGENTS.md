# AGENTS.md

The rules of `@mostrajs/admin-ui`, in `packages/admin-ui/`. The [root AGENTS.md](../../AGENTS.md) holds the repository's rules, which apply here too. This file adds the package's own. Paths below are written from `packages/admin-ui/`.

`@mostrajs/admin-ui` is the form toolkit of the Mostra plugins: form fields, layouts, blocks and media inputs for the Medusa Admin. It is a library, not a Medusa plugin. Why it is a package: [sub-admin-ui](../../.ai/specs/media/ended/2026-12-25-sub-admin-ui.md).

---

## Always

- **MUST import nothing of another Mostra package.** What belongs to a plugin, such as its config or its routes, comes in through props, a provider or a hook the plugin gives. `eslint.config.ts` refuses `@mostrajs/*`.
- **MUST put code without React and Medusa that a server or a unit test needs in `src/shared/`.** `eslint.config.ts` holds its boundary. No storefront imports this package, so a helper a storefront needs goes to the `src/shared/` of the plugin it belongs to.
- **MUST create a context that crosses the package's entry with `getOrCreateContext`,** of `src/store/`. Two plugins can bring two copies of this package, and a `createContext` of a module would not reach the fields of the other copy. The rules for changing a stored value are in its JSDoc.
- **MUST add a text in English and Polish at once,** in `src/i18n/json/`, read through `useManagerFormFieldsTranslation`. A count gets every Polish plural form. The translations' unit test fails on a key one language lacks.
- **MUST run `yarn build:types` at the root after a change, before a check of a plugin.** The plugins typecheck, test and run against `dist/`. `yarn dev` rebuilds it on every change. Why not `yarn build`: the root `AGENTS.md`, "Policy".
- **MUST run the CMS's `yarn test:admin` for a change of how a field or a form behaves,** as the root `AGENTS.md`, "Validation Commands", says. Its scenarios are the browser tests of this package too.

---

## Package Contract

- **The public contract** is what the entries `.`, `./shared` and `./i18n` export, the namespace `manager-form-fields` with its keys, and the key of the store on `globalThis`. An entry exports what a plugin uses, no more. From 1.0 an additive change is a minor version and anything else is a major one. Below 1.0 a breaking change is a minor, which its changeset and commit message call breaking.
- **A value of a closed set that a plugin hands in is typed as a text,** such as `"always" | "publish"`, not as an enum. Two enums with the same values do not fit each other, so an enum here would refuse the plugin's own.
- **The build has two formats.** `dist/esm` is for Vite, which reads the condition `module`. `dist/cjs` is for Node.js, and its declarations are the types of both.

---

## Project Structure

```
src/
├── index.ts               - the components, the hooks and their types; the . entry
├── manager-form-fields/   - the fields, the layouts and the blocks field
├── media/                 - the media inputs, the library and the upload
├── stacked-modal-shell/   - a stacked modal with an open prop
├── store/                 - the contexts every copy of the package shares
├── i18n/                  - the texts and the hook that reads them; the ./i18n entry has the texts
└── shared/                - code without React and Medusa; the ./shared entry
```
