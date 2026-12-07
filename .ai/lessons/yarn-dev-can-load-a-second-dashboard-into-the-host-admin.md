---
{"title": "yarn dev can load a second dashboard into the host's Admin", "modules": [], "areas": ["tooling", "admin"], "topics": ["tooling"]}
---

# yarn dev can load a second dashboard into the host's Admin

Under `yarn dev` a linked host serves the plugin's Admin from `src/admin` in the plugin, and Vite resolves
a bare import from the importing file. A package the plugin's Admin imports therefore comes from the
plugin's own `node_modules`, unless the host's Admin dedupes it. `@medusajs/admin-bundler` 2.22.7 dedupes
only `react` and `react-dom` (`dist/index.js:1384`, `resolve.dedupe`).

Vite pre-bundles each import id once, from the first file that imports it. The host's dashboard imports
`@medusajs/dashboard` and `@medusajs/dashboard/hooks` itself, so those come from the host. Only the plugin
imports `@medusajs/dashboard/components`, so it comes from the plugin's copy. On 2026-11-29 a pnpm host's
`node_modules/.vite/deps/_metadata.json` gave that entry a `src` of
`../medusa-plugin-cms/node_modules/@medusajs/dashboard/dist/components.mjs`, and the Admin failed with
`useExtension must be used within a ExtensionProvider` from `LayoutComposerRoot`. The provider came from the
host's dashboard and the component from the plugin's, so each copy had a context of its own.

A host installing the plugin from npm never meets the second copy: the built Admin imports every one of these
packages, and the host resolves them all from its own `node_modules`.

The host's `admin.vite` in `medusa-config.ts` is merged into the Admin's Vite config with `mergeConfig`
(`dist/index.js:1457-1459`). A host fixes it with `admin: { vite: () => ({ resolve: { dedupe: [...] } }) }`.
The list holds every package with a React context that the plugin's Admin shares with the dashboard: `@medusajs/dashboard`, `@medusajs/ui`,
`@tanstack/react-query`, `react-router-dom` and `react-i18next`. Then stop the host, delete its
`node_modules/.vite` and start it again. With one copy installed the list changes nothing, so it may stay
in the host's config.

When a host's Admin under `yarn dev` fails on a missing provider or context that works with the published
plugin, look at `.vite/deps/_metadata.json` for an entry whose `src` points into the plugin, and add that
package to the host's `dedupe`. The steps for a contributor are in `CONTRIBUTING.md`.
