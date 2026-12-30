# Contributing

The packages live in `packages/`, one folder each, in one Yarn workspace. Run `yarn install`, the
validation gate and `yarn changeset` at the root, and a package's own scripts, such as `yarn dev` and its
integration tests, in its folder.

- [SDLC.md](SDLC.md) - how a change goes from an idea to a release: specs, branches, changesets, the
  validation gate and the release steps.
- [CODE_REVIEW.md](CODE_REVIEW.md) - what a review checks and how severe a finding is.
- [AGENTS.md](AGENTS.md) - the rules AI agents follow here, and each package's own in its `AGENTS.md`,
  such as [packages/cms/AGENTS.md](packages/cms/AGENTS.md) with the CMS's public contract and its
  [architecture](packages/cms/AGENTS.md#architecture): how the config reaches a step, the Admin and the
  store, and the domains of `src/lib/`.

## Running the CMS in a Medusa project

This section shows how to run the CMS and its rich text editor linked into a Medusa project while you change them. The CMS lives in `packages/cms/`, and the editor in `packages/rich-text-lexical/`. Run `yarn install` at the repository's root, and the plugin's commands in `packages/cms/`.

### Requirements

- Node.js `>=22.22.0`
- Yarn 4, through Corepack: `corepack enable`
- A Medusa v2 project to link the plugin into

### Linking

> [!NOTE]
> [Create a Plugin](https://docs.medusajs.com/learn/fundamentals/plugins/create) in Medusa's docs explains `plugin:publish`, `plugin:develop`, and `plugin:add`, which link a plugin through yalc.

The plugin needs [`@mostrajs/admin-ui`](packages/admin-ui), the form toolkit from this repository, and a project with rich text fields needs [`@mostrajs/rich-text-lexical`](packages/rich-text-lexical), so you link all three packages.

In the repository, once:

```bash
yarn install                     # at the root
yarn build                       # at the root: builds every package
cd packages/admin-ui
npx yalc publish --no-scripts    # to the local yalc registry
cd ../cms
npx yalc publish --no-scripts
cd ../rich-text-lexical
npx yalc publish --no-scripts
```

Publish the plugins with `npx yalc publish`, not with `npx medusa plugin:publish`. Their `package.json` files name the versions of the other packages as `workspace:^`. Only the `yalc` command replaces them with versions that a project can install.

If the project installs with pnpm, first tell pnpm where the toolkit is. Otherwise pnpm looks for the version that the plugin needs on npm. Add the path from the root of the project, such as this one for a backend in `apps/backend/`, to `pnpm-workspace.yaml`:

```yaml
overrides:
  "@mostrajs/admin-ui": "file:./apps/backend/.yalc/@mostrajs/admin-ui"
```

In the project, once:

```bash
npx medusa plugin:add @mostrajs/admin-ui @mostrajs/cms @mostrajs/rich-text-lexical
```

Add all three packages. Without the toolkit, Medusa stops with `Cannot find module '@mostrajs/admin-ui/shared'`.

Then start the plugin in `packages/cms/`:

```bash
yarn dev                         # recompiles on every change, and pushes the plugin
```

Do the same in `packages/rich-text-lexical/`, in a second terminal, when the project installs with pnpm or when you change the editor. [`yarn dev`](#yarn-dev) below says why.

Register the CMS in the project's `medusa-config.ts`, as [Getting started](packages/cms/docs/getting-started.md) shows, and the editor, as [its README](packages/rich-text-lexical/README.md#basic-setup) shows.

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

### `yarn dev`

Run `yarn dev` in the folder of each package you change, each in a terminal of its own. The root has no `yarn dev`.

The packages read each other's built files, so a package needs the build of those it depends on. `@mostrajs/admin-ui` comes first, then `@mostrajs/cms`, then `@mostrajs/rich-text-lexical`. After a fresh clone or a change of branch, run `yarn build` once at the root, which builds them in this order.

When you change several packages, start `yarn dev` in the same order. Start the next package when the one before it shows `watching for file changes`. In `packages/admin-ui/`, that line is `Watching for file changes.` A plugin clears its build when `yarn dev` starts, so a package started too early reports `Cannot find module`. Its JavaScript is still written, and a restart removes the errors.

In `packages/cms/` and in `packages/rich-text-lexical/`, `yarn dev` runs `medusa plugin:develop`. On every change, it compiles the backend into `.medusa/server` and pushes the result to the linked project, which restarts on its own. The plugin's Admin is not bundled. The project serves the Admin straight from `src/admin` in the plugin, so you see an Admin change when you reload the page.

- The plugin goes to every project that you linked it into, not only to the one you work on. Link the toolkit into each of them, or remove the plugin there with `npx yalc remove @mostrajs/cms`.
- Do not run `yarn build` while `yarn dev` runs. `yarn build` replaces `.medusa/server` with a bundled Admin and cuts the link to the source until you start `yarn dev` again.
- `yarn dev` writes no type declarations. When the project's typecheck must see a change to a config type, run `yarn build:types` in the package's folder, then `npx yalc publish --push --no-scripts`. At the root, `yarn build:types` builds the form toolkit and writes the declarations of both plugins.
- `yarn dev` pushes the plugin only when a file changes, not when it starts. To bring a linked project up to date, run `npx yalc publish --push --no-scripts` in the package's folder.
- When you push to the project, you push what `yarn dev` compiled last. If `yarn dev` is stopped, start it before you push.
- Vite in the project keeps its own pre-bundled copy of `@mostrajs/cms/admin-extensions`. After you change that entry point, or after `yarn dev` restarts, stop the project, delete `node_modules/.vite` in the project, and start the project again.
- If the project installs with pnpm, push only what `yarn dev` compiles, for each plugin you linked. A pushed `yarn build` serves the plugin's bundled Admin, and in a pnpm project that bundle cannot find the plugin's own packages, such as Lexical.

To try a build in a pnpm project, run `yarn build` at the root and `yarn pack` in the folder of each package. Then run `pnpm add <path-to-admin-ui>/package.tgz <path-to-cms>/package.tgz <path-to-rich-text-lexical>/package.tgz` in the project.

### Changing the form toolkit

The fields, the layouts and the media inputs of the plugin's forms are in `packages/admin-ui/`. The plugin and the project read its build in `dist/`, not its source. `yarn dev` in `packages/admin-ui/` rebuilds `dist/` on every change.

- The project's Admin takes the toolkit from this repository, so you see a change when you reload the page.
- The project's server takes `@mostrajs/admin-ui/shared` from its own copy. After you change `src/shared/`, run `npx yalc publish --push --no-scripts` in `packages/admin-ui/` and restart the project.
- After a fresh clone or a change of branch, run `yarn build:admin-ui` at the root. Without the build, the plugin's typecheck fails with `Cannot find module '@mostrajs/admin-ui'`.

## Testing the CMS

This section covers how the plugin's tests run and where a new test goes.

### Unit tests

```bash
yarn test:unit
```

Unit tests sit next to the code they test, as `src/**/__tests__/<name>.unit.spec.ts`. They need no database. The `Test*` models and the config over them come from the test module, and `src/lib/__tests__/fixtures.ts` re-exports them.

### Integration tests

Integration tests boot a Medusa app with a real Postgres, so they run manually, and only when the risk is real. The database starts and stops at the repository's root, and the tests run in `packages/cms/`. One cycle looks like this:

```bash
yarn test:db:up                 # at the root: Postgres 16 in Docker on localhost:5432
cd packages/cms
yarn test:db:generate           # only after a change to a Test* model
yarn test:integration:http      # integration-tests/http/**/*.spec.ts
yarn test:integration:modules   # src/modules/*/__tests__/**/*.integration.spec.ts
cd ../..
yarn test:db:down               # at the root: stop it and drop its volume, freeing port 5432
```

Run the cycle by hand. Of these tests, CI runs only the [Admin tests in a browser](#admin-tests-in-a-browser).

`medusaIntegrationTestRunner` creates a database per run and drops it afterwards. It reaches Postgres through `DB_HOST`, `DB_USERNAME`, and `DB_PASSWORD`. `integration-tests/setup.js` sets them to the values in the root's `docker-compose.test.yml`, unless the environment or a `.env.test` file sets other values. The runner always connects on port `5432`, so stop any other Postgres listening there.

#### Test app

The test app is the `medusa-config.ts` in `packages/cms/`. It loads the plugin's own `src`, with its routes, its workflows, and the CMS module. It also loads a test module in `integration-tests/modules/test-content/`, which stands in for a project's content module. The test module holds the `Test*` models, their `MedusaService`, and `cms-config.ts`, the CMS config over them. A second test module, `integration-tests/modules/test-cms/`, has the key `cms`. It stands in for a module of the project's own that runs beside the plugin's. Neither the test app nor the test module is in the published package, because `tsconfig.json` keeps both out of the build.

#### Test migrations

`medusaIntegrationTestRunner` creates the tables by running migrations, so the test module keeps its own migrations in `integration-tests/modules/test-content/migrations/`. Generate them in `packages/cms/` while the test database is up:

```bash
yarn test:db:generate
```

`db:generate` checks the database connection before it diffs the models against the snapshot. The test app has no `databaseUrl`, so the `test:db:generate` script points `db:generate` at the Docker Postgres. The command writes nothing to the database.

Regenerate the migrations after any change to a `Test*` model. Commit the new migration together with `.snapshot-test-content.json`, because the next `db:generate` diffs the models against that snapshot.

#### Writing an integration test

- An HTTP test goes in `integration-tests/http/<area>/<name>.spec.ts`. A workflow test goes in the file of the route that runs the workflow, or in a file of its own in that folder.
- `createAdminHeaders(container)` from `integration-tests/utils/admin.ts` signs an admin token for `/admin` routes.
- Each file sets `jest.setTimeout(60 * 1000)` and states in its JSDoc that it runs manually.

### Admin tests in a browser

`yarn test:admin`, in `packages/cms/`, opens the Admin of the test app in Chromium, edits documents as an editor does, and checks what each save sends. It uses the Postgres of the integration tests and a new database each time. CI runs it on a pull request that changes a form. How to run the tests, read their report and write one is in [packages/cms/integration-tests/admin/README.md](packages/cms/integration-tests/admin/README.md).

## Pull requests

Run the validation gate at the repository's root, as [SDLC.md](SDLC.md) lists it:

```bash
yarn build
yarn lint
yarn typecheck
yarn typecheck:admin
yarn format:check
yarn test:unit
```

When a project would notice your change, add a changeset with `yarn changeset` at the root.
