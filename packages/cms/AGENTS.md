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
  `codee-medusa-backend-conventions`, `references/file-layout.md`: sanitising, slugs, media types and rich
  text, which the server, the Admin, the form toolkit and a storefront (through the `./shared` and `./shared/rich-text` entries) all
  import. `eslint.config.ts` holds its boundary. Everything else stays in `src/lib/` (main spec D36).
- **MUST give a check a `validate-` step of its own,** as `validate-cms-publish` is. Two steps check their own
  input instead: `list-cms-documents` its `order` and page size, and `create-cms-media` the file. So no workflow
  can read or store past these checks (user, 2026-12-17).
- **MUST log through one prefix constant**, `LOG_PREFIX`, never a bracketed literal repeated across
  files.
- **MUST add an Admin text in English and Polish at once.** A key goes to `en.json` and `pl.json` of its
  namespace in the same change - `src/admin/i18n/json/` for the Content screens, read through
  `useAdminTranslation`, and `src/admin/components/manager-form-fields/i18n/json/` for the form toolkit and
  media, read through `useManagerFormFieldsTranslation`; a count gets every Polish plural form. The
  translations' unit test fails on a key one language lacks.

---

## Plugin Contract

- **The public contract** is the config types (`src/lib/config/types/`, a file per subject, all exported
  from the package root but `config-value.ts`), what the package root, `./workflows`,
  `./admin-extensions`, `./shared`, `./shared/rich-text` and `./shared/rich-text/renderers/react` export,
  the rich text format the store routes serve (its node types and their keys), the shapes of the Admin and store routes, the inputs and outputs of the exported
  workflows, and the events. From 1.0 an additive change is a minor version and anything else is
  breaking: a major version, stated in its changeset and its commit message. Below 1.0 a breaking change
  is a minor, which its changeset and commit message call breaking; anything else is a patch.
- **Until a project depends on a published version, the contract changes freely.** A change to the
  contract keeps no compatibility bridge and is not marked breaking: no major version and no breaking
  note in a spec, a changeset or a commit message. The rule above applies from the first project that
  depends on a published version on (user, 2026-12-02). `0.3.0` is the exception: it is called breaking, as
  nobody can tell who uses the package (user, 2026-12-07).
- **The columns of `collectionColumns`, `blockColumns` and `areaColumns` are a host's schema.** When a version
  adds or changes one, its changeset asks the host to run `db:generate` and `db:migrate`.

---

## Project Structure

```
src/
├── admin/         - the Admin Content screens
├── api/           - Admin and store routes
├── lib/           - config types, registry and pure helpers, a folder per topic; its index.ts is the package root
│   ├── config/      - defineConfig, the config types and the checks of its texts
│   ├── registry/    - the config as the plugin reads it, with its routes and slugs
│   ├── collection/, block/, area/, field/ - the definition of each: its checks, columns and types
│   ├── layout/      - the sections of a form, with their texts and validation scopes
│   ├── document/    - a document's content: its schema, rows, areas, blocks, versions, media and relations
│   ├── media/, media-provider/ - the media config, and the provider that stores the files
│   ├── service/     - MostraService, the base class of a host's module service, and the Query context it reads
│   └── model/, cache/ - the checks of a host's data model, and the cache tag of a collection
├── modules/cms/   - the module mostra_cms: holds the project's config and the versions' table
├── shared/        - pure helpers the plugin and a storefront both use; the ./shared entry
│   ├── rich-text/   - the rich text format: its features, check and render tree; the ./shared/rich-text entry
│   └── rich-text/renderers/react/ - the React adapter of the rich text renderer, on the rest of shared/; the ./shared/rich-text/renderers/react entry
└── workflows/cms/ - workflows and steps
```

A save goes through these parts, in this order:

1. The middleware `src/api/middlewares/verify-document-body.ts` checks the shape of the body.
2. The route in `src/api/admin/cms/collections/[collection]/documents/` runs a workflow.
3. The workflow in `src/workflows/cms/workflows/` runs its steps. Its JSDoc lists them in order.
4. The steps read, check and write the document with the functions of `src/lib/document/`.
