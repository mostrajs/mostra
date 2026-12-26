# AGENTS.md

The rules of `@mostrajs/rich-text-lexical`, in `packages/rich-text-lexical/`. The [root AGENTS.md](../../AGENTS.md) holds the repository's rules, which apply here too. This file adds the package's own. Paths below are written from `packages/rich-text-lexical/`.

`@mostrajs/rich-text-lexical` is the Lexical editor of the `richtext` fields of `@mostrajs/cms`. It is a Medusa plugin, because its Admin code registers the editor. It has no routes, workflows or tables. The contract it fills in is `RichTextEditor` in [packages/cms](../cms/AGENTS.md), and why it is a package: [sub-rich-text-package](../../.ai/specs/cms/2026-12-25-sub-rich-text-package.md).

---

## Always

- **MUST import Lexical in `src/admin/editor/` alone.** `src/admin/cell-renderers.tsx` loads that folder with `import()`, so Lexical loads when a rich text field first shows. One static import elsewhere would load it with every Admin page, on the server or in a storefront. `eslint.config.ts` refuses it.
- **MUST put the format, its checks and its renderers in `src/shared/`.** The server, the Admin and a storefront run the same code there. It imports nothing of Medusa. From `@mostrajs/cms` it imports `./shared`, and only types from the root. React is allowed in `src/shared/renderers/react/` alone.
- **MUST keep the functions of the format pure,** and let none throw on a value it cannot read, as `RichTextFormat` of the CMS asks.
- **MUST add a feature in every place that knows it, in one change:** its factory in `src/shared/features/`, the check of its nodes, the render tree, the editor's extension and toolbar, and the texts.
- **MUST add a text in English and Polish at once,** in `src/admin/i18n/json/`, under `richText` of the namespace `manager-form-fields`. The translations' unit test fails on a key one language lacks.
- **MUST build the CMS before a check of this package,** after a change to `src/shared/` or `src/admin-extensions/` of the CMS. This package reads the built files of the CMS.
- **MUST run the CMS's `yarn test:admin` for a change of how the editor behaves,** as the root `AGENTS.md`, "Validation Commands", says. Its scenarios are the browser tests of this package too, and its test app reads this package's build.

---

## Package Contract

- **The public contract** is what the entries `.`, `./shared` and `./shared/renderers/react` export, the options of `lexicalEditor`, the name `lexical` that it registers the editor under, and the format of a document: its node types and their keys. From 1.0 an additive change is a minor version and anything else is a major one. Below 1.0 a breaking change is a minor, which its changeset and commit message call breaking.
- **The format grows only by addition.** Hosts have stored documents, so no node type and no key is renamed or removed.
- **`@mostrajs/cms` is a required peer.** The renderers import the link checks from `@mostrajs/cms/shared`, so a storefront needs the CMS too. Every other peer is optional.

---

## Project Structure

```
src/
├── lib/                 - lexicalEditor and the checks of its options; the . entry
├── shared/              - the format, the features, their checks and the HTML renderer; the ./shared entry
│   └── renderers/react/ - the React renderer; the ./shared/renderers/react entry
└── admin/
    ├── cell-renderers.tsx - registers the editor when the Admin starts; Medusa sets the file's name
    ├── editor/            - the editor, the only folder that imports Lexical
    └── i18n/              - the editor's texts
```
