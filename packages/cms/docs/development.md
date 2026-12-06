# Development

This page shows how to run the plugin linked into a Medusa project while you change it. It is for contributors. [Tests](./tests.md) covers the tests, and [SDLC.md](../../../SDLC.md) covers how a change reaches a release.

The plugin lives in `packages/cms/` of the [mostrajs/mostra](https://github.com/mostrajs/mostra) repository, a Yarn workspace. Run `yarn install` at the repository's root, and the plugin's commands in `packages/cms/`.

## Requirements

- Node.js `>=22.22.0`
- Yarn 4, through Corepack: `corepack enable`
- A Medusa v2 project to link the plugin into

## Linking

> [!NOTE]
> [Create a Plugin](https://docs.medusajs.com/learn/fundamentals/plugins/create) in Medusa's docs explains `plugin:publish`, `plugin:develop`, and `plugin:add`, which link a plugin through yalc.

In the plugin:

```bash
yarn install                # at the repository's root
cd packages/cms
npx medusa plugin:publish   # once, to the local yalc registry
yarn dev                    # recompiles and pushes on every change
```

In the project, once:

```bash
npx medusa plugin:add @mostrajs/cms
```

Register the plugin in the project's `medusa-config.ts`, as [Getting started](./getting-started.md) shows.

In the same file, add the packages that the dashboard and the plugin's Admin share to the Admin's `dedupe`:

```ts
// medusa-config.ts
module.exports = defineConfig({
  // ...projectConfig, modules, plugins
  admin: {
    vite: () => ({
      resolve: {
        dedupe: [
          "@medusajs/dashboard",
          "@medusajs/ui",
          "@tanstack/react-query",
          "react-router-dom",
          "react-i18next",
        ],
      },
    }),
  },
})
```

Under `yarn dev`, the project's Admin loads the plugin's Admin from its source. Vite then takes a package the plugin imports from the `node_modules` of the plugin's repository, and Medusa dedupes only `react` and `react-dom`.

Without the list, the Admin can load a second copy of the dashboard and fails with `useExtension must be used within a ExtensionProvider`. With the plugin installed from npm, there is one copy of each package, so the list changes nothing.

Then start the project with `medusa develop`.

## `yarn dev`

`yarn dev` runs `medusa plugin:develop`. On every change, it compiles the backend into `.medusa/server` and pushes the result to the linked project, which restarts on its own. The plugin's Admin is not bundled. The project serves the Admin straight from `src/admin` in the plugin, so you see an Admin change when you reload the page.

- Do not run `yarn build` while `yarn dev` runs. `yarn build` replaces `.medusa/server` with a bundled Admin and cuts the link to the source until you start `yarn dev` again.
- `yarn dev` writes no type declarations. When the project's typecheck must see a change to a config type, run `npx tsc -p tsconfig.json --emitDeclarationOnly`, then `npx yalc publish --push --no-scripts`.
- When you push to the project, you push what `yarn dev` compiled last. If `yarn dev` is stopped, start it before you push.
- Vite in the project keeps its own pre-bundled copy of `@mostrajs/cms/admin-extensions`. After you change that entry point, or after `yarn dev` restarts, stop the project, delete `node_modules/.vite` in the project, and start the project again.
- If the project installs with pnpm, push only what `yarn dev` compiles. A pushed `yarn build` serves the plugin's bundled Admin, and in a pnpm project that bundle cannot find the plugin's own packages, such as Lexical.

To try a build in a pnpm project, run `yarn build` and `yarn pack` in `packages/cms/`, then `pnpm add <path-to-the-plugin>/package.tgz` in the project.

## Pull requests

Run the validation gate at the repository's root, as [SDLC.md](../../../SDLC.md) lists it:

```bash
yarn lint
yarn typecheck
yarn typecheck:admin
yarn format:check
yarn test:unit
```

When a project would notice your change, add a changeset with `yarn changeset` at the root.
