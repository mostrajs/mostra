---
{"title": "A unit-tested Admin helper imports the toolkit from shared", "modules": ["cms"], "areas": ["admin", "testing"], "topics": ["testing", "tooling"]}
---

# A unit-tested Admin helper imports the toolkit from shared

The main entry of the form toolkit, `@mostrajs/admin-ui`, exports its components beside its helpers. A `.ts` helper that imports a value from it loads every component, and with them `@medusajs/dashboard/components`. The dashboard reads constants that the Admin's Vite sets, so a test in Node.js stops with `ReferenceError: __BACKEND_URL__ is not defined` before it runs. A type-only import is erased and loads nothing.

Found on 2026-11-19, when the toolkit was in the CMS and its index pulled `.tsx` files into a test. It came back on 2026-12-25 with the package: 12 suites of the rich text editor failed, as the features they test hold toolbar components that read the toolkit's texts with `useManagerFormFieldsTranslation`.

Rule: a `.ts` helper under `src/admin/` imports the toolkit's helpers from `@mostrajs/admin-ui/shared`, which loads neither React nor Medusa. Where a tested file has to reach a component, as in the rich text editor, the constants are in `globals` of `packages/cms/jest.config.js`. A new version of the dashboard can read a new one: look for `__NAME__` in `node_modules/@medusajs/dashboard/dist/components.js`.
