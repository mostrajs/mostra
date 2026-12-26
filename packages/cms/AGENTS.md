# AGENTS.md

The rules of `@mostrajs/cms`, in `packages/cms/`. The [root AGENTS.md](../../AGENTS.md) holds the
repository's rules, which apply here too. This file adds the CMS's own. Paths below are written from
`packages/cms/`.

`@mostrajs/cms` is a CMS for Medusa. A project models its content as ordinary Medusa
data models and registers them in a config; the plugin provides the workflows, the Admin and store APIs
and the Admin **Content** screens. It owns no content table.

---

## Always

- **MUST enforce every rule on the server, and mirror it in the Admin where it can run there.** A save is
  always checked by the server, whatever sent it. A data rule and code in `src/shared/` run in the browser
  through the same `buildDocumentSchema`; a rule the browser cannot run - a host's `server*` function, a
  check against stored data - reaches the editor through the `validate` route while they type. A new rule
  goes to the server first, and to the client by the same code, never by a copy.
- **MUST put a helper that code outside the plugin also uses in `src/shared/`,** the shared role of
  `codee-medusa-backend-conventions`, `references/file-layout.md`: sanitising, slugs and media
  types, which the server, the Admin and a storefront (through the `./shared` entry) all import. `eslint.config.ts` holds its boundary. Everything else goes to `src/lib/`, at the level of
  [Architecture](#architecture) where its code runs (main spec D36).
- **MUST name no rich text editor in `src/`,** in a message and an example too (user, 2026-12-26). The CMS reads
  an editor through `RichTextEditor` and `RichTextFormat`, and its unit tests run on a small editor of their own,
  `src/lib/__tests__/utils/build-test-editor.ts`. Only the test app uses a real one,
  [`@mostrajs/rich-text-lexical`](../rich-text-lexical/AGENTS.md).
- **MUST throw on the server when a `richtext` field has no `format`.** A `null` in its place would delete the
  content at the next save. Only the Admin handles a field without one.
- **MUST build a form from `@mostrajs/admin-ui`,** the form toolkit in [packages/admin-ui](../admin-ui/AGENTS.md).
  A `.ts` file imports its helpers from `@mostrajs/admin-ui/shared`, as the main entry loads the dashboard.
  Code in `src/shared/` imports nothing of it, as a storefront loads that code.
- **MUST give a check a `validate-` step of its own,** as `validate-cms-publish` is. Two steps check their own
  input instead: `list-cms-documents` its `order` and page size, and `create-cms-media` the file. So no workflow
  can read or store past these checks (user, 2026-12-17).
- **MUST, on a Medusa version bump, compare `MEDUSA_LOCALES`** in `src/lib/registry/constants/medusa-locales.ts` with `defaultLocales` of the new `@medusajs/translation`, in `src/loaders/defaults.ts` of Medusa's repository, and copy what Medusa added or removed. The config check refuses a base language outside the copy. Why: T14 of [sub-cms-translations](../../.ai/specs/cms/2026-11-06-sub-cms-translations.md).
- **MUST log through one prefix constant**, `LOG_PREFIX`, never a bracketed literal repeated across
  files.
- **MUST add an Admin text in English and Polish at once.** A key goes to `en.json` and `pl.json` of its
  namespace in the same change - `src/admin/i18n/json/` for the Content screens, read through
  `useAdminTranslation`. The texts of the fields are in [`@mostrajs/admin-ui`](../admin-ui/AGENTS.md), and those
  of the rich text editor in [`@mostrajs/rich-text-lexical`](../rich-text-lexical/AGENTS.md). A count gets every Polish plural form. The
  translations' unit test fails on a key one language lacks.

---

## Plugin Contract

- **The public contract** is the config types (`src/lib/config/types/` and
  `src/lib/config/admin-shared/types/`, a file per subject, all exported from the package root but
  `config-value.ts`, `config-context.ts` and `field-defaults.ts`), what the package root, `./workflows`,
  `./admin-extensions` and `./shared` export, the contract of a rich text editor among them, the shapes of the Admin and store routes, the inputs and outputs of the exported
  workflows, and the events. From 1.0 an additive change is a minor version and anything else is
  breaking: a major version, stated in its changeset and its commit message. Below 1.0 a breaking change
  is a minor, which its changeset and commit message call breaking; anything else is a patch.
- **Until a project depends on a published version, the contract changes freely.** A change to the
  contract keeps no compatibility bridge and is not marked breaking: no major version and no breaking
  note in a spec, a changeset or a commit message. The rule above applies from the first project that
  depends on a published version on (user, 2026-12-02). `0.3.0` is the exception: it is called breaking, as
  nobody can tell who uses the package (user, 2026-12-07).
- **A type that a host fills in takes the texts of an enum, written `` `${FieldType}` ``,** so a host writes `"text"` or `FieldType.TEXT`: the config types, and a media provider's `stores` and `by`. The functions that build the registry convert the value with `as FieldType`, and the registry, the Admin, the API and the plugin's own code keep the enums (user, 2026-12-25).
- **The agent skills follow the contract and the docs.** The skills in
  [mostrajs/skills](https://github.com/mostrajs/skills) teach a host's coding agent the config, the models,
  the Store API and the workflows, and link to the pages of `docs/`. When a change alters the contract, or
  renames, moves or removes a docs page, it updates the skills in a PR to that repository. The skills PR
  merges with the docs of the change, as the skills fetch the live pages. The PR of the change links the
  skills PR, or says why the skills need no change (user, 2026-12-22).
- **The columns of `collectionColumns`, `blockColumns` and `areaColumns` are a host's schema.** When a version
  adds or changes one, its changeset asks the host to run `db:generate` and `db:migrate`.

---

## Project Structure

```
src/
├── admin/         - the Admin Content screens
├── api/           - Admin and store routes
├── lib/           - the domains, each with an entry (see "Architecture"); its index.ts is the package root
├── modules/cms/   - the module mostra_cms: holds the project's config, its registry and the versions' table
├── shared/        - pure helpers the plugin and a storefront both use; the ./shared entry
└── workflows/cms/ - workflows and steps
```

---

## Architecture

### From the config to a step, the Admin and the store

```
options.config         the plugin's option in medusa-config.ts
  registerRegistry     the module's loader builds the registry when Medusa starts, and stops the start on
                       an invalid config or none
    prepareRegistry    prepareConfigContext, prepareBlock and prepareCollection per content type, prepareRoutes
  CmsModuleService     holds the registry the loader built, and getRegistry() returns it
step                   const { registry, collection } = await cms.getCollection(slug)
middleware             await req.scope.resolve<CmsModuleService>(CMS_MODULE).getCollection(slug)
Admin                  listCmsCollectionsStep projects the registry for GET /admin/cms/collections, and
                       the form checks a document with buildDocumentSchema of lib/document/admin-shared
store                  verify-store-query checks the query against collection.storeQuery, then
                       listPublishedCmsDocumentsWorkflow or getPublishedCmsDocumentWorkflow reads the
                       documents, and buildStoreDocument shapes each
```

When an editor saves a document, these parts run in this order:

1. The middleware `src/api/middlewares/verify-document-body.ts` checks the shape of the body.
2. The route in `src/api/admin/cms/collections/[collection]/documents/` runs a workflow.
3. The workflow in `src/workflows/cms/workflows/` runs its steps. Its JSDoc lists them in order.
4. The steps read, check and write the document with the functions of `src/lib/document/`.

The plugin has two services. `CmsModuleService`, in `src/modules/cms/`, is its own module: it keeps the
config and the registry, which steps and middlewares read through it. `MostraService`, in
`src/lib/service/`, is the base class of a host's module service: it reads the Query context the
plugin's store reads pass.

### The domains of `src/lib/`

Each domain has an entry, its `index.ts`, with one line per file that code outside the domain imports.
Code outside a domain imports only the entry. Inside a domain, files import each other by their paths,
never their own entry, and a test may import any file. A domain imports only the domains above it in the
table, not even through a third. A new domain takes its place in the table and joins `LIB_DOMAINS` in
`eslint.config.ts`, which refuses any other path.

| Domain | Its entry gives | Reads |
|---|---|---|
| `media-provider/` | `AbstractMediaProvider`, `FileMediaProvider` and the media types | - |
| `config/` | `defineConfig`, the config types and the checks of their texts | `media-provider` |
| `model/` | `describeModel` and the checks of a host's data model | `config` |
| `field/` | the fields, their schemas, defaults and rich text editors | `config`, `media-provider`, `model` |
| `layout/` | the sections of a form, their texts and validation scopes | `config`, `field` |
| `area/` | the area model, its columns and the areas of a content type | `config`, `model` |
| `block/` | `prepareBlock`, `blockColumns` and the blocks an area reaches | `area`, `config`, `field`, `layout`, `model` |
| `collection/` | `prepareCollection`, `collectionColumns`, the table, actions and store queries | `area`, `block`, `config`, `field`, `layout`, `model` |
| `media/` | `prepareMedia`, the media config | `config`, `media-provider` |
| `registry/` | `prepareRegistry`, `validateConfig` and the registry's types | every domain above but `media-provider` and `layout` |
| `service/` | `MostraService` and its Query context | - |
| `document/` | a document's schema, rows, areas, blocks, versions, media, relations and store shape | every domain above but `media` |
| `cache/` | `formatCollectionCacheTag` and `listRelatedCacheTags` | `collection`, `registry` |

### Where a file goes

A file goes to the level where its code runs:

| Level | Runs | Takes from Medusa | Imported by |
|---|---|---|---|
| `src/shared/` | everywhere, a storefront included | nothing | storefront, Admin, server |
| `src/lib/<domain>/admin-shared/` | in the Admin and on the server | types only | Admin, server |
| the rest of `src/lib/<domain>/` | on the server | anything | server |

A domain's `admin-shared/` has an entry of its own, which its `index.ts` exports. A file there imports its
own folder, another domain's `admin-shared` entry, `src/shared/` and types of Medusa, nothing else. The
Admin imports `src/lib/` only through `lib/<domain>/admin-shared`, so no server code loads in the
browser.
