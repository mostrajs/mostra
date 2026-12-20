# Registry Flow and Domain Entries

**Date:** 2026-12-18
**Status:** done
**Task:** MOS-72
**Area:** backend
**Related:** [main-spec](../2026-11-04-main-spec.md), D6,
[sub-config-start-check](../2026-11-21-sub-config-start-check.md),
[sub-store-query-flow](./2026-12-19-sub-store-query-flow.md),
[sub-table-prefix](./2026-12-06-sub-table-prefix.md),
[sub-lib-structure-review](./2026-11-21-sub-lib-structure-review.md)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-12-18-sub-registry-flow.md`

## TLDR

The config reaches a step through a module-level variable, three container accessors, and functions that
take up to seven positional arguments. This sub-spec changes how the data travels, and nothing a host or
an editor sees:

- `CmsModuleService` keeps the registry it builds from its own `config` option, in place of the
  module-level `let` in `get-registry.ts`. A step or a middleware reaches the registry through one call of
  the service, which returns the registry and the collection together.
- `prepareRegistry` builds one context of the values every content type shares. `prepareBlock` and
  `prepareCollection` take that context in place of five and seven arguments.
- Each named helper keeps a file of its own beside its caller, as `codee-ts-code-conventions` asks. The
  domain's entry, not `export`, says what the rest of the plugin may use (R6).
- Each domain of `lib/` gets an entry, its `index.ts`, which lists what the domain gives the rest of the
  plugin. Code outside a domain imports it only through the entry, and `yarn lint` keeps it so. A domain
  then works as an internal package: an entry, and details behind it.
- A file sits where its code can run. The code that the Admin and the server both run moves to an
  `admin-shared/` folder of its domain, which loads nothing of Medusa at runtime and has an entry of its
  own. The Admin imports `lib/` only through these entries, and `yarn lint` keeps it so (R9).
- `packages/cms/AGENTS.md` gets an "Architecture" section that shows a reader the path from the config
  to a step, the Admin and the store, and what each domain gives.

All of it ships in one pull request (R8).

## Problem

Six things make the path from the config to a step hard to follow:

1. **The registry is a hidden singleton.** `getRegistry` keeps it, or its error, in a module-level `let`,
   apart from the service that has the config it is built from. Nine step tests load their step again
   through `jest.isolateModules` to start from an empty registry, as `get-cms-document.unit.spec.ts` does.
2. **A step reaches the registry twice.** 13 steps call both `getRegistry(container)` and
   `getCollection(container, slug)`, and `getCollection` reads the same registry again.
3. **The shared values travel as positional arguments.** `prepareRegistry` works out `fieldDefaults`,
   `translationNs`, `maxDepth`, the area model, and the configs of every block and collection. Then it
   passes them one by one: `prepareCollection` takes 7 arguments and `prepareBlock` 5. A new shared value
   changes every signature on its way down.
4. **An export tells nothing.** Every helper has a file of its own and is exported, even when one file
   calls it, so any file of the plugin may import it. `lib/` has 355 files of 34 lines on average, and
   256 of its functions are exported against 15 private ones.
5. **Nothing tells what a domain gives from its details.** A step imports the file it needs from deep
   inside a domain, and so does another domain. Of the 110 files of `document/`, code outside it imports
   50, and nothing shows which 50.
6. **Nothing tells which code the Admin may load.** The Admin imports 137 paths into `lib/`. Whether a
   file runs in the browser shows only in its imports and theirs, and one runtime import of
   `@medusajs/framework` along the way breaks the Admin.

## Current State and Evidence

- `src/modules/cms/service.ts` - `CmsModuleService` keeps the `config` option and returns it from
  `getConfig()`, a synchronous method with the lint rule `@medusajs/service-methods-must-be-async` turned
  off.
- `src/modules/cms/index.ts` - the module's loader `validateConfigTables` stops the start when a table
  starts with `mostra_` ([sub-table-prefix](./2026-12-06-sub-table-prefix.md)). It stays as it is.
- `src/lib/registry/container/` - `getRegistry` (`get-registry.ts`) keeps the registry or its error and
  logs the error once under `LOG_PREFIX`. `buildRegistry` throws `UNEXPECTED_STATE` without a config.
  `getCollection` throws `NOT_FOUND` for an unknown slug. `getMediaProvider` throws `NOT_ALLOWED` without
  a media provider and creates the provider with the caller's container.
  [sub-lib-structure-review](./2026-11-21-sub-lib-structure-review.md), "Deviations kept", left them
  impure until the registry moves into the CMS module.
- 26 steps read the registry: 20 call `getCollection`, 18 call `getRegistry`, and 4 call
  `getMediaProvider`. The 5 middlewares in `src/api/middlewares/` call `getCollection` or `getRegistry`,
  and the media routes' middleware in `src/api/admin/cms/media/middlewares.ts` calls `getMediaProvider`
  for the provider's `maxFileSize`. 27 step tests mock the container's `CMS_MODULE` with `getConfig`, and
  the 3 tests of `container/` test the accessors.
- `src/lib/registry/definition/prepare-registry.ts` - builds the shared values and passes them to
  `prepareBlock` (`lib/block/prepare-block.ts`) and `prepareCollection`
  (`lib/collection/definition/prepare-collection.ts`), one argument each. `prepareRegistry` is the only
  caller of both.
- `main-spec.md`, "Architecture" - a folder of `lib/` imports only the folders before it: `config/`
  first, `registry/` after `block/` and `collection/`. A type that `block/` and `collection/` read
  therefore cannot live in `registry/`. The order does not name `lib/service/`, which
  [sub-store-query-flow](./2026-12-19-sub-store-query-flow.md) added for `MostraService`, the base class
  of a host's module service. It imports only `shared/`.
- `@medusajs/modules-sdk`, `src/loaders/utils/load-internal.ts:300-319` in Medusa's repository - a
  module's container registers the app's `logger`, so the service can log as `getRegistry` does today.
- `codee-medusa-backend-conventions`, `references/workflows-and-steps.md`, "Where data is read and
  written" - a middleware that reads no data, such as a token checked against its module's options, runs
  no workflow. A middleware that reads the registry from the service is that case.
- `codee-ts-code-conventions`, `references/code-layout.md`, "When a helper leaves its unit" - a named
  helper goes to a file of its own beside its caller, or to the `utils/` of that folder, even with one
  consumer. A Medusa step keeps its helpers in its own file (`codee-medusa-backend-conventions`,
  `references/file-layout.md`). The rule that kept a helper of one caller in the caller's file, from
  2026-12-20, was withdrawn the same day (R6).
- Imports that cross the boundary of a domain of `lib/`, by a count of the files that are not tests on
  2026-12-19: 176 from `workflows/`, 10 from `api/`, 3 from `modules/`, 2 from `admin-extensions/`, 137
  from `admin/`, and 560 between the domains of `lib/`. The files of each domain that code outside it
  imports, which its entry would list:

  | Domain | Files | Imported from outside |
  |---|---|---|
  | `area/` | 14 | 9 |
  | `block/` | 10 | 4 |
  | `cache/` | 2 | 2 |
  | `collection/` | 56 | 11 |
  | `config/` | 29 | 25 |
  | `document/` | 110 | 50, 4 of them by the Admin only |
  | `field/` | 61 | 23, 1 of them by the Admin only |
  | `layout/` | 25 | 7 |
  | `media/` | 5 | 2 |
  | `media-provider/` | 10 | 6 |
  | `model/` | 9 | 6 |
  | `registry/` | 34 | 7 |
  | `service/` | 9 | 3 |

- The Admin imports runtime functions of `lib/`, such as `buildDocumentSchema`, `listDocumentBlocks` and
  `buildEditedDocument`. The server runs the same functions: `validate-cms-document` checks a save
  with `buildDocumentSchema`, as `packages/cms/AGENTS.md` asks a rule to run on both sides by the same
  code. 52 files of `lib/` import `@medusajs/framework` at runtime, and `packages/cms/package.json`
  declares no `sideEffects`.
- The files of `lib/` that `src/admin/` and `src/admin-extensions/` reach, directly or through other
  files of `lib/`, by a walk of the imports on 2026-12-20: 81 of 375. None imports anything outside the
  plugin at runtime. From Medusa they take types only: `z` from `@medusajs/framework/zod` 17 times, and
  `MedusaContainer`, `QueryConfig`, `BaseEntity` and `DmlEntity` in `config/types/media.ts`,
  `config/types/collection.ts`, `config/types/content-type.ts`, `collection/types/store-query.ts` and
  `media-provider/abstract-media-provider.ts`. By domain: `document/` 36, `field/` 17, `config/` 11,
  `layout/` 4, `media-provider/` 4, `collection/` 3, `area/` 2, and `block/`, `media/`, `model/` and
  `registry/` 1 each. `cache/` and `service/` have none.
- Why an entry cannot simply re-export both kinds of file to the Admin:
  - `yarn dev` serves the plugin's Admin from its source
    ([yarn-dev-serves-the-plugin-admin-from-its-source](../../../lessons/yarn-dev-serves-the-plugin-admin-from-its-source.md)).
    Vite's dev server drops no unused export: the browser loads every module an entry names.
  - `medusa plugin:build` builds the Admin with every dependency and peer of the package as external
    (`@medusajs/admin-bundler`, `dist/index.js`, `plugin`). Rollup takes an external import for one with
    side effects, so it keeps `import "@medusajs/framework"` even when nothing of it is used.
- `src/shared/` is the code a storefront of any framework imports, through the `./shared`,
  `./shared/rich-text` and `./shared/rich-text/renderers/react` entries. Its boundary in
  `eslint.config.ts`, `SHARED_BOUNDARY`, refuses anything of `@medusajs/`, types included, any React,
  and any other folder of the plugin. The Admin's 81 files need Medusa's types, so they cannot move
  there. `packages/cms/package.json` also exports `"./*"`, so a built file of any folder can be imported
  by its path. The contract in `packages/cms/AGENTS.md` names only the entries.
- Medusa's dashboard, `packages/admin/dashboard/src` at `2f8579b6786`, never imports
  `@medusajs/framework`. It takes types from `@medusajs/types` (604 imports) and the code it shares
  with the server from `@medusajs/admin-shared` (70).
- `packages/cms/eslint.config.ts` draws the boundaries of the form toolkit, `shared/` and Lexical with
  `no-restricted-imports` and `regex` patterns. A later config for a file replaces the rule's patterns
  for it, so each config repeats `LEXICAL_BOUNDARY`. The installed lint plugins bring no rule that tells
  a type import from a runtime one. ESLint's own `no-restricted-syntax` does, by the `importKind` of an
  import in the TypeScript parser's tree.
- `src/lib/index.ts` is the package root, which a host imports. It reaches into the domains' files.
- `.ai/specs/references/local/payload-4-beta-7-analysis.md` - Payload turns the raw config into a
  sanitized one once, blocks first, then collections (`P/config/sanitize.ts:427-559`).
- Medusa's repository at `2f8579b6786` (2026-12-18):
  - `packages/modules/index/src/services/index-module-service.ts` - the Index Module builds a
    structure from its options as the CMS builds the registry. The constructor keeps the options in
    `moduleOptions_`. `buildSchemaObjectRepresentation_` builds the structure once and keeps it on the
    instance, in `schemaObjectRepresentation_` and `schemaEntitiesMap_`. The service's
    `__hooks.onApplicationStart` calls it when the app starts.
  - `packages/modules/index/src/utils/build-config.ts` - `buildSchemaObjectRepresentation(schema)` is a
    plain function that builds the structure. Its helpers take the values they share as one object:
    `processEntity(entityName, { entitiesMap, servicesEntityMap, moduleJoinerConfigs, objectRepresentationRef })`.
  - Each file exports one function and keeps the helpers only it calls private: `core/core-flows/src`
    has 40 exported functions against 110 private ones, `modules/order/src` 17 against 37.
  - `packages/core/core-flows/src` gives each domain an entry. `src/index.ts` has `export *` per domain,
    a domain's `index.ts` has `export *` from `steps` and `workflows`, and each of those has `export *`
    per file. No rule keeps the entries: in `product/`, 17 imports go through `../../common` and 10 past
    it, to `../../common/steps/emit-event`.
  - Each package has an `AGENTS.md` with "Using this package", "Architecture", "Development" and
    "Gotchas", in at most 150 lines. `packages/modules/order/AGENTS.md` walks through an order change in
    four steps, with the names of the functions and files.

## Target Behavior

- A host, an editor and a storefront see no change: every route answers as before, a config error
  answers with the same message, and the registry is still built on the first CMS request.
- A step or a middleware reads the registry through `CmsModuleService`, and no file of `lib/` reads the
  container.
- `prepareRegistry` gives the error messages it gives today, for every config the unit tests cover.
- Code outside a domain of `lib/` imports it through the domain's entry, and `yarn lint` refuses any
  other path. The package root exports the names it exports today.
- The Admin and the host's Admin code in `src/admin-extensions/` import `lib/` only through the
  `admin-shared/` entries. No file in `admin-shared/` loads Medusa at runtime, and `yarn lint` refuses
  one that does. The Admin loads in `yarn dev` and in a host's build with no code of
  `@medusajs/framework`.
- A reader of `packages/cms/AGENTS.md` finds the path from the config to a step, the Admin and the
  store in one section, and what each domain gives.

## Proposed Solution

### Decisions

User, 2026-12-18, on the recommendations of the review of the draft:

- **R1. This sub-spec moves the registry into the CMS module, built on the first request.**
  [sub-config-start-check](../2026-11-21-sub-config-start-check.md) keeps the start check alone and
  depends on this sub-spec: it builds the registry at start, through the service's
  `__hooks.onApplicationStart` or a loader. A change of behavior stays apart from a change without one.
  Rejected: MOS-14 takes the move as well, which would ship the move and the new start behavior as one
  change.
- **R2. The service's methods are async.** Medusa's lint rule wants async service methods, and every
  caller, a step or a middleware, is already async. Rejected: synchronous methods, each with the rule
  turned off, as `getConfig()` does.
- **R3. The 19 functions of `lib/document/` that take the whole `Registry` keep their type.** The type
  changes no flow. Rejected: `Pick<Registry, "area" | "blocks" | "maxDepth">` in this sub-spec.
- **R4. Every domain of `lib/` gets an entry, `index.ts`, in this sub-spec (changed by the user on
  2026-12-19).** Code outside a domain imports it only through the entry, and a lint rule keeps it so.
  The concern about the storefront's bundle holds for `shared/` only, which keeps its entries as they
  are. The Admin imports through the `admin-shared/` entries (R9). Rejected: a later sub-spec, which would change the steps' imports in a
  second pull request.
- **R5. One context for the preparation.** `prepareRegistry` builds a `ConfigContext` once, as Payload
  sanitizes a config once and Medusa's Index Module passes its shared values as one object. Rejected:
  a class that holds the values, which would put state in `lib/`, whose functions are pure.
- **R6. Each named helper keeps a file of its own beside its caller (changed by the user on 2026-12-20,
  final).** The domain's entry says what the rest of the plugin may use, so an exported helper is no API.
  Rejected: a helper that one file calls stays in that file, not exported, which made `prepare-collection.ts`
  grow to 271 lines.
- **R7. An "Architecture" section in `packages/cms/AGENTS.md`,** in the shape of Medusa's package
  files. The main spec's "Architecture" and `CONTRIBUTING.md` link to it, so the topic has one source.

User, 2026-12-19:

- **R8. One pull request for the whole sub-spec.** Each phase still leaves the plugin working and ends
  in its own commits, so a reviewer reads the pull request phase by phase. Rejected: a pull request per
  phase.

User, 2026-12-20:

- **R9. A file sits where its code can run.** Three levels, each importing only itself and the levels
  that run in more places:

  | Level | Runs | Takes from Medusa | Imported by |
  |---|---|---|---|
  | `src/shared/` | everywhere, a storefront included | nothing | storefront, Admin, server |
  | `lib/<domain>/admin-shared/` | in the Admin and on the server | types only | Admin, server |
  | the rest of `lib/<domain>/` | on the server | anything | server |

  The 81 files the Admin reaches move to the `admin-shared/` folders of their domains. The name is the
  meaning of Medusa's `@medusajs/admin-shared`: code the server shares with the Admin. Rejected:
  - the Admin's paths into a domain's files, outside the lint rule, which leaves the Admin out of the
    rule and problem 6 as it is
  - the Admin through the domains' entries, which relies on a bundler dropping the server's code, and
    Vite's dev server drops none
  - `"sideEffects": false`, which every host's bundler would read, and which drops a file with an effect
    at import without a word
  - an `admin.ts` entry beside `index.ts`, which a lint rule cannot keep, as a file on its list may reach
    Medusa through another domain
  - `src/shared/`, which refuses Medusa's types and is the storefront's
  - `lib/shared/`, a second `shared` with other rules, and a domain of domains
  - the names `admin/` and `client/`, which say the server does not use it, `isomorphic/`, and `common/`,
    which Medusa's `core-flows` uses for shared steps
- **R10. `service/` comes before `document/` in the order of the layers (agent, from the imports the code
  holds).** `document/store/` reads
  `MOSTRA_QUERY_CONTEXT_KEY` and `PopulateWhere` of `service/`, and `service/` imports no domain of
  `lib/`. Through the entries, a domain after its reader would load half built.
- **R11. The small helpers of `media-provider/` go to its `utils/`:** `isMimeTypeList`, `isPublicUrl` and
  `formatPublicUrl`, with their tests. Rejected: private helpers in `file-media-provider.ts`.
- **R12. Phase 3 and the return of P2.3 go in one commit,** made once the phase passes the gate, on the
  user's request. Each moved file shows in it as a rename. Rejected: a commit per step.

### Domain entries

- **What an entry lists.** One line per file that code outside the domain imports: `export *` for a
  file of functions or constants, `export type *` for a file of types. A file that only the domain
  itself or its tests import stays out, so the entry names the domain's API and nothing else. This is
  the shape of Medusa's `core-flows`, which has `export *` per file, without its folder barrels.
- **Who imports through it.** `api/`, `workflows/`, `modules/`, the package root `lib/index.ts`, and
  every other domain of `lib/`. The Admin imports through the `admin-shared/` entries. A test may import
  any file, as it tests the domain's details.
- **Inside a domain.** Files import each other by relative path, as today. A file never imports its own
  domain's entry, which would load the entry while the entry loads the file.
- **The order of the layers.** It holds as today: a domain imports only the domains before it. An entry
  therefore makes no cycle between domains.
- **The lint rule.** `no-restricted-imports` in `eslint.config.ts`, beside the boundaries the file
  already draws. A path that reaches past another domain's folder, such as `lib/document/rows/...`, is
  refused, and so is a path to the file's own entry. The rule leaves tests out, and each new config
  keeps `LEXICAL_BOUNDARY`, as a later config replaces the rule's patterns.

### The part a domain shares with the Admin

- **What goes there.** A file that the Admin needs, directly or through another file, and that loads
  nothing of Medusa at runtime. It keeps its path inside the domain under `admin-shared/`, such as
  `lib/document/admin-shared/schema/build-document-schema.ts`. A new file goes there when the Admin
  needs it. It stays in the rest of the domain when it needs the server.
- **Its entry.** `admin-shared/index.ts` lists, one line per file, what the Admin and the rest of the
  plugin import from it. The domain's `index.ts` brings it in with `export * from "./admin-shared"`, so
  the server sees one entry per domain.
- **What it imports.** Its own folder by relative path, the `admin-shared/` entry of a domain before it,
  `src/shared/`, and types of `@medusajs/framework` through `import type`. Never the rest of its own
  domain, another domain's `index.ts`, or Medusa at runtime. Each file is checked alone, and the
  checks hold for the whole chain: a file in `admin-shared/` imports only files that pass the same
  checks.
- **Who imports it.** `src/admin/` and `src/admin-extensions/`, only through the entries, and the rest of
  its domain by relative path. The form toolkit in `src/admin/components/` imports no `lib/` at all, as
  today.
- **The lint rule.** `no-restricted-imports` refuses, from `src/admin/` and `src/admin-extensions/`, a
  path into `lib/` other than `lib/<domain>/admin-shared`, and from `admin-shared/`, a path out of it
  other than another domain's `admin-shared` entry and `src/shared/`. `no-restricted-syntax` refuses, in
  `admin-shared/`, an `ImportDeclaration` from `@medusajs/` whose `importKind` is `value`.

### Data flow

```
options.config
  └─ CmsModuleService.getRegistry(): on the first call, prepareRegistry(config), kept on the instance
       └─ prepareRegistry(config)
            context = prepareConfigContext(config)
            blocks[slug] = prepareBlock(entry, areaModel.description, context) for each block
            collections[slug] = prepareCollection(entry, areaModel?.description, context) for each collection
            prepareRoutes, then the checks of the registry as a whole
step:        const { registry, collection } = await cms.getCollection(input.collection)
middleware:  await req.scope.resolve<CmsModuleService>(CMS_MODULE).getCollection(slug)
media step:  const provider = await cms.buildMediaProvider(container)
imports:     import { prepareDocumentWrite } from "../../../lib/document"
Admin:       import { buildDocumentSchema } from "../../../lib/document/admin-shared"
```

### Files after the change

```
modules/cms/service.ts                       getRegistry, getCollection, buildMediaProvider
lib/config/types/config-context.ts           new: the ConfigContext type, readable by block/ and collection/
lib/config/types/field-defaults.ts           moved from field/types/, so the context imports only config/
lib/registry/
  container/                                 removed, with its 3 tests
  definition/prepare-config-context.ts       new: builds the context from 3 helpers, each in its own file
  definition/prepare-registry.ts             passes the context
lib/collection/definition/prepare-collection.ts   (config, areaModel, context)
lib/block/prepare-block.ts                   (config, areaModel, context)
lib/<domain>/index.ts                        new, for each of the 13 domains: the domain's entry
lib/<domain>/admin-shared/                   new, in 11 domains: the 81 files the Admin reaches, moved
lib/<domain>/admin-shared/index.ts           new: what the domain shares with the Admin
lib/index.ts                                 the package root, through the entries, with the same names
eslint.config.ts                             the rules that keep the entries and admin-shared/
```

A merged file is about 150 to 290 lines, `prepare-collection.ts` the largest. Each moved helper keeps its
name and its JSDoc.

### Architecture section

The section has at most 150 lines with the rest of `packages/cms/AGENTS.md`:

- the path from the config to the registry, a step, the Admin's projection and a store read, as the
  data flow above
- the layers of `lib/` in their order, moved from the main spec's "Architecture", with `service/` in
  its place
- the two services: `CmsModuleService`, the plugin's own module, which holds the registry, and
  `MostraService`, the base class of a host's module service, which reads the plugin's Query context
- each domain in one line: what its entry gives, and the domains it reads
- the three levels of R9, and where a new file goes
- the paths of a save and of a read, the save's moved from the file's "Project Structure"

### Alternatives Considered

- **A class `CmsRegistry` in `lib/` with methods `getCollection` and `getBlock`:** it holds the same data
  as the plain `Registry`, adds an instance to the pure layer, and a step still has to find it.
- **The registry registered in the app's container by a loader:** a module's loader registers into the
  module's own container, not the app's, so a step could not resolve it by key.
- **Each step keeps `getRegistry(container)` and the module-level state moves to the service behind it:**
  it keeps two calls per step and the hidden accessor that sub-lib-structure-review recorded.
- **A workspace package per domain, such as `@mostrajs/cms-document`:** each needs a build, a version and
  a changeset, while a host installs the CMS as one. A folder with an entry and a lint rule draws the
  same boundary.
- **Folder barrels, `export * from "./rows"`, as `core-flows` chains them:** the entry then exports
  every file of its folders, internal helpers included, and names no API.
- **Entries without a lint rule, as Medusa has them:** `core-flows` reaches past its entries 10 times in
  one domain, so the entry stops telling the API from the details.
- **Named re-exports, `export { prepareDocumentWrite } from "..."`:** a file exports one function, so a
  line per file lists the same, and a file of types brings its types in one line.

## Contracts

`CmsModuleService`, new methods. They are internal: the plugin exports no service type to a host, and
the routes and their answers do not change.

```ts
/** Builds the registry on the first call and keeps it, or its error, for the life of the service. */
async getRegistry(): Promise<Registry>

/** The registry and one of its collections, by slug. Throws NOT_FOUND for an unknown slug. */
async getCollection(slug: string): Promise<{ registry: Registry; collection: RegistryCollection }>

/** A new media provider on the caller's container. Throws NOT_ALLOWED without a media provider. */
async buildMediaProvider(container: MedusaContainer): Promise<AbstractMediaProvider>
```

The errors keep today's types and messages: `UNEXPECTED_STATE` without a config, the config's own error,
logged once under `LOG_PREFIX`, `NOT_FOUND` and `NOT_ALLOWED`.

`lib/` functions:

```ts
type ConfigContext = {
  blocks: BlockConfig[]              // every block's config, which areas and relationships name
  collections: CollectionConfig[]    // every collection's config, which relationships name
  fieldDefaults: FieldDefaults
  maxDepth: number
  translationNs?: string
}

prepareConfigContext(config: Config): ConfigContext
prepareBlock(config: BlockConfig, areaModel: ModelDescription, context: ConfigContext): RegistryBlock
prepareCollection(
  config: CollectionConfig,
  areaModel: ModelDescription | undefined,
  context: ConfigContext
): Omit<PreparedCollection, "storeQuery">
```

`prepareRegistry(config: Config): Registry` keeps its signature. It prepares the area model before the
context, as today, keeps its `RegistryAreaModel` for the registry, and passes its description to
`prepareBlock` and `prepareCollection` beside the context. The context holds only types of `config/`, so
it sits in `config/types/` without breaking the order of the layers: `model/` comes after `config/`.

A domain's entry, internal to the plugin. A host reaches the plugin only through the package root,
`lib/index.ts`, whose names do not change:

```ts
// lib/document/index.ts - one line per file that code outside the domain imports
export * from "./admin-shared"
export * from "./rows/prepare-document-write"
export * from "./read-document/build-read-document"
export type * from "./types/document-write"

// lib/document/admin-shared/index.ts - what the domain shares with the Admin
export * from "./schema/build-document-schema"
export * from "./blocks/list-document-blocks"
```

## Data Model and Persistence

None. No model, table or migration changes.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The plugin is registered without a config | the first CMS request answers `UNEXPECTED_STATE`, as today | service unit test |
| The config is invalid | every CMS request answers the config's error, logged once | service unit test: two calls, one log |
| Two requests arrive before the registry is built | the first call builds the registry before its first `await`, as `prepareRegistry` is synchronous, and the second finds it built | service unit test: two calls, one build |
| An unknown collection slug | `NOT_FOUND`, the same message as today | service unit test, `ensure-collection` through the HTTP tests |
| A media step without a media provider | `NOT_ALLOWED`, the same message as today | service unit test |
| A config that the unit tests of `prepareRegistry` reject | the same message as today | `prepare-registry*.unit.spec.ts` pass unchanged |
| A step imports a function of `document/` | the same function, through `lib/document` | `yarn typecheck`, `yarn test:unit` |
| A file of `api/`, `workflows/`, `modules/` or `lib/` reaches past another domain's folder | `yarn lint` refuses it | P3.4, once by hand |
| A file imports its own domain's entry | `yarn lint` refuses it | P3.4, once by hand |
| A test imports a file inside another domain | allowed | `yarn lint` passes |
| A domain imports a domain after it, through its entry | a value is `undefined` when the module loads | the order of the layers forbids it, and the unit and HTTP tests load every step |
| The package root after the change | the same exported names | the diff of `lib/index.ts` changes only its paths, and `yarn pack:check` passes |
| A file of `src/admin/` imports a domain's `index.ts` or a file past `admin-shared/` | `yarn lint` refuses it | P3.4, once by hand |
| A file in `admin-shared/` imports Medusa at runtime, such as `MedusaError` | `yarn lint` refuses it | P3.4, once by hand |
| A file in `admin-shared/` imports the rest of its domain or another domain's `index.ts` | `yarn lint` refuses it | P3.4, once by hand |
| A file in `admin-shared/` imports a type of `@medusajs/framework` | allowed: the build erases it | `yarn lint` passes |
| The Admin in `yarn dev` | loads no code of `@medusajs/framework` | the user's linked host, after Phase 3 |
| The Admin built by `medusa plugin:build` | holds no import of `@medusajs/framework` | `grep -rl "@medusajs/framework" .medusa/server/src/admin` in `packages/cms/` lists no file after `yarn build`, as `index.mjs` only loads its chunks |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A step still imports a removed accessor | medium | workflows | `yarn typecheck` fails on the import | none |
| A moved helper changes an error message | medium | registry | `prepare-registry*.unit.spec.ts` pass unchanged | none |
| A test mocks `getConfig` and the step now calls `getCollection` | low | tests | one test helper builds the real service from a config | none |
| This sub-spec and sub-store-query-flow change the same files | medium | `collection/`, steps | Phase 1 starts once sub-store-query-flow is merged | a rebase of the steps' imports |
| One pull request changes several hundred files | medium | review | each phase ends in its own commits, and the moves of P3.1 and the imports of P3.3 are commits of their own | a long review |
| An entry brings backend code into the Admin's bundle | high | Admin | the Admin imports only `admin-shared/`, which the lint rules keep free of Medusa at runtime, and the grep of the built Admin | none |
| Git records a moved file as deleted and added | medium | history | P3.1 moves the 81 files in a commit of its own, before any edit, and `git status --short` shows each as `R` | none |
| A unit test loads a whole domain for one import | low | tests | `yarn test:unit`'s time before and after, in the pull request | slower unit tests |

**Rollout:** no changeset, as no route, answer or option changes: the change reaches npm with the next release. A host needs no step.
One pull request (R8).

**Rollback:** revert the pull request. No data, table or option depends on it.

## Dependencies

- [sub-store-query-flow](./2026-12-19-sub-store-query-flow.md) merged, as it changes
  `lib/collection/store/` and `list-cms-documents.ts`.
- The helper rule of `codee-ts-code-conventions` as R6 states it, which the copy installed here gets once
  the change in codee-skills is pushed and installed.

## Acceptance Criteria

- [ ] `src/lib/registry/container/` does not exist, and `grep -rn "getRegistry(container\|getCollection(container\|getMediaProvider(" src` finds nothing.
- [ ] No step test uses `jest.isolateModules` to reset the registry.
- [ ] `prepareBlock` takes 3 arguments and `prepareCollection` 3, and the context type is in `lib/config/types/`.
- [ ] Each file this sub-spec changes holds one function, and each named helper it calls has a file of its own.
- [ ] `prepare-registry*.unit.spec.ts` and the HTTP tests of `integration-tests/http/cms/` pass unchanged.
- [ ] Each of the 13 domains of `src/lib/` has an `index.ts`, which lists only the files code outside the domain imports.
- [ ] Code outside a domain imports it only through its entry, and `yarn lint` refuses any other path.
- [ ] The 81 files the Admin reaches sit in the `admin-shared/` folders of 11 domains, each with an entry, and `src/admin/` and `src/admin-extensions/` import `lib/` only through these entries.
- [ ] `yarn lint` refuses a runtime import of `@medusajs/` in `admin-shared/`, and a path out of it other than another `admin-shared` entry or `src/shared/`.
- [ ] After `yarn build`, no file of `.medusa/server/src/admin/`, its chunks included, holds `@medusajs/framework`.
- [ ] `lib/index.ts` exports the same names, and `yarn build` and `yarn pack:check` pass.
- [ ] `packages/cms/AGENTS.md` has an "Architecture" section that names each domain's entry, and the main spec and `CONTRIBUTING.md` link to it.
- [ ] `yarn lint`, `yarn typecheck`, `yarn format:check` and `yarn test:unit` pass at the root.

## Phasing

The four phases go in one branch and one pull request (R8). Each ends in commits that pass the gate, so
a reviewer can follow them in order.

### Phase 1 - The registry in the CMS module

**Goal:** steps and middlewares read the registry through the service, and the module-level state is
gone. A host runs as before.

**Prerequisites:** sub-store-query-flow merged.

**Exit gate:** the gate of AGENTS.md passes, and the HTTP tests of `integration-tests/http/cms/` pass on
the user's yes. In a linked host, the Admin's collections, a document's page and a store read work.

### Phase 2 - One context for the preparation

**Goal:** `prepareBlock` and `prepareCollection` take the context, and each helper of the changed files
keeps a file of its own.

**Prerequisites:** Phase 1.

**Exit gate:** the gate passes, and `prepare-registry*.unit.spec.ts` pass unchanged.

### Phase 3 - Domain entries

**Goal:** each domain of `lib/` has an entry, the code the Admin needs sits in `admin-shared/`, code
outside a domain imports it only through an entry, and `yarn lint` keeps it so.

**Prerequisites:** Phase 2, so the entries list the files left after the merges.

**Exit gate:** the gate of AGENTS.md passes, `yarn build` and `yarn pack:check` included, with the
user's `yarn dev` stopped, and the built Admin holds no `@medusajs/framework`. The HTTP tests of
`integration-tests/http/cms/` and `yarn test:admin` pass on the user's yes. In a linked host, under the
user's `yarn dev`, the Admin's collections, a document's page and a store read work.

### Phase 4 - The architecture section

**Goal:** a reader finds the plugin's data flow and its domains in `packages/cms/AGENTS.md`.

**Prerequisites:** Phase 3, so the section names the final functions and entries.

**Exit gate:** `yarn format:check` passes, and every path and function the section names exists.

## Implementation Plan

### Phase 1

1. **P1.1 - The service builds and keeps the registry**
   - **Outcome:** `CmsModuleService` has `getRegistry`, `getCollection` and `buildMediaProvider`, as
     "Contracts" says.
   - **Areas:** `src/modules/cms/service.ts`, `src/modules/cms/__tests__/`.
   - **Changes:** the constructor takes `logger` from the module's container. `getRegistry` keeps
     `{ registry } | { error }` on the instance, with the code of `get-registry.ts` and
     `build-registry.ts`. `getCollection` and `buildMediaProvider` take the code of `get-collection.ts`
     and `get-media-provider.ts`.
   - **Verification:** a unit test of the service per `codee-medusa-testing`: the scenarios of "Edge
     Cases" for the service, and one log for two failed calls.
   - **Verified:** `src/modules/cms/__tests__/service.unit.spec.ts`, 9 tests, on 2026-12-20.

2. **P1.2 - A test helper for the service**
   - **Outcome:** a step test builds the container's `CMS_MODULE` from a config in one call.
   - **Areas:** `src/workflows/cms/steps/__tests__/utils/build-test-cms-module.ts`.
   - **Changes:** `buildTestCmsModule(config)` returns a real `CmsModuleService` on the config, with a
     logger stub. `MedusaService`'s constructor only keeps its container, so a test needs no mock of the
     service, and each call starts from a registry not built yet.
   - **Verification:** used by the tests of P1.3.
   - **Verified:** the 27 step tests of P1.3 use it, on 2026-12-20.

3. **P1.3 - Steps read the registry through the service**
   - **Outcome:** the 26 steps call the service, and their tests build it with the helper of P1.2.
   - **Areas:** `src/workflows/cms/steps/`, `src/workflows/cms/steps/__tests__/`.
   - **Changes:** `getRegistry(container)` and `getCollection(container, slug)` become one
     `await cms.getCollection(slug)` or `await cms.getRegistry()`. `getMediaProvider(container)` becomes
     `await cms.buildMediaProvider(container)`. `jest.isolateModules` leaves the 9 tests that reset the
     registry.
   - **Verification:** `yarn test:unit` passes, and no step test uses `jest.isolateModules` for the
     registry.
   - **Verified:** `yarn test:unit`, 244 suites and 1991 tests, and `grep isolateModules` finds no step
     test, on 2026-12-20.

4. **P1.4 - Middlewares read the registry through the service**
   - **Outcome:** the 5 middlewares of `src/api/middlewares/` and the media routes' middleware resolve
     the service from `req.scope`.
   - **Areas:** `src/api/middlewares/`, `src/api/admin/cms/media/middlewares.ts`.
   - **Changes:** the call to `getCollection` or `getRegistry` becomes the service's method.
     `receiveMediaFile` turns async and reads `maxFileSize` from `await cms.buildMediaProvider(req.scope)`
     before it hands the request to multer.
   - **Verification:** the HTTP tests of `admin-cms-collections.spec.ts`, `admin-cms-documents.spec.ts`,
     `admin-cms-media.spec.ts` and `store-cms-documents.spec.ts`, on the user's yes.
   - **Verified:** every HTTP test of `integration-tests/http/cms/`, 15 suites and 323 tests, on
     2026-12-20.

5. **P1.5 - The accessors are removed**
   - **Outcome:** `src/lib/registry/container/` and its 3 tests are gone.
   - **Areas:** `src/lib/registry/container/`, the main spec's "Architecture".
   - **Changes:** delete the folder. The main spec says that the CMS module holds the registry.
     `read-published-cms-documents.spec.ts` reads its collection through the service.
   - **Verification:** the grep of "Acceptance Criteria" finds nothing, and the gate passes.
   - **Verified:** the grep finds nothing, and `yarn lint`, `yarn typecheck`, `yarn format:check` and
     `yarn test:unit` pass, on 2026-12-20.

### Phase 2

1. **P2.1 - The context is built once**
   - **Outcome:** `prepareConfigContext(config)` returns the `ConfigContext`, and `prepareRegistry` calls
     it.
   - **Areas:** `src/lib/config/types/config-context.ts`,
     `src/lib/registry/definition/prepare-config-context.ts`,
     `src/lib/registry/definition/prepare-registry.ts`.
   - **Changes:** the type goes to `config/types/`. `FieldDefaults` moves there from `field/types/`, and the area
     model stays outside the context, so the type imports only `config/`. The function takes the code that builds the shared
     values out of `prepareRegistry`, with `prepareMaxDepth`, `validateMaxDepth` and
     `validateTranslationNs` as its helpers, each in its own file.
   - **Verification:** `prepare-registry*.unit.spec.ts` pass unchanged.
   - **Verified:** `prepare-registry*.unit.spec.ts` pass unchanged, on 2026-12-20.

2. **P2.2 - `prepareBlock` and `prepareCollection` take the context**
   - **Outcome:** the signatures of "Contracts".
   - **Areas:** `src/lib/block/prepare-block.ts`, `src/lib/collection/definition/prepare-collection.ts`,
     `src/lib/registry/definition/prepare-registry.ts`.
   - **Changes:** each reads the shared values from the context. `prepareRegistry` passes the context.
   - **Verification:** `yarn typecheck` and `prepare-registry*.unit.spec.ts` pass unchanged.
   - **Verified:** `yarn typecheck`, and `prepare-registry*.unit.spec.ts` unchanged, on 2026-12-20.

3. **P2.3 - Each helper keeps a file of its own**
   - **Outcome:** the 13 helpers of `prepareBlock`, `prepareCollection`, `prepareRegistry` and
     `prepareConfigContext` sit in files of their own, at the paths they had before this sub-spec.
   - **Areas:** `src/lib/block/`, `src/lib/collection/definition/`, `src/lib/collection/store/`,
     `src/lib/collection/singleton/`, `src/lib/registry/definition/`.
   - **Changes:** each helper keeps its name, its body and its JSDoc, and its file imports other domains
     through their entries. `list-store-columns.unit.spec.ts` tests `listStoreColumns`, and
     `prepare-store-query.unit.spec.ts` builds its columns with it.
   - **Verification:** each caller's file holds one function, and the gate passes.
   - **Verified:** the 13 helpers have the bodies they had before this sub-spec, and the four callers have
     50 to 189 lines. `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test:unit` with 244
     suites and 1991 tests, pass, on 2026-12-20.

### Phase 3

1. **P3.1 - The code the Admin needs moves to `admin-shared/`**
   - **Outcome:** the files `src/admin/` and `src/admin-extensions/` reach sit in the `admin-shared/`
     folders of their domains, each at its old path under `admin-shared/`.
   - **Areas:** `src/lib/<domain>/`, for the 11 domains of "Current State and Evidence".
   - **Changes:** the walk of the imports at the start of the step lists the files, as in "Current State
     and Evidence". Two commits: the `git mv` of the files alone, so git records each as a rename, then
     the paths of every import that names a moved file.
   - **Verification:** after the first commit, `git status --short` showed each file as `R`. After the
     second, `yarn typecheck` and `yarn test:unit` pass, and the walk finds no file outside
     `admin-shared/` that the Admin reaches.
   - **Verified:** the 81 files and the 18 tests named after them moved with `git mv`, and the index
     shows each as `R`, in the one commit of R12. `yarn typecheck`, and `yarn test:unit` with 244 suites and
     1991 tests, pass, and the walk finds the 81 files in `admin-shared/` only, on 2026-12-20.

2. **P3.2 - Each domain has an entry**
   - **Outcome:** `src/lib/<domain>/index.ts` for the 13 domains: `area`, `block`, `cache`,
     `collection`, `config`, `document`, `field`, `layout`, `media`, `media-provider`, `model`,
     `registry` and `service`. `src/lib/<domain>/admin-shared/index.ts` for the 11 that have that folder.
   - **Areas:** `src/lib/*/index.ts`, `src/lib/*/admin-shared/index.ts`.
   - **Changes:** each entry lists, one `export *` or `export type *` line each, the files that code
     outside its folder imports, by a count over `src/` at the start of the step. A domain's `index.ts`
     opens with `export * from "./admin-shared"` when it has the folder. A file that only its folder or
     its tests import stays out.
   - **Verification:** `yarn typecheck` passes, and the count lists no file outside its entry.
   - **Verified:** 13 entries and 11 `admin-shared` entries list 154 files, and `yarn typecheck`
     passes, on 2026-12-20.

3. **P3.3 - Imports go through the entries**
   - **Outcome:** `api/`, `workflows/`, `modules/`, `lib/index.ts` and each domain import another
     domain through its `index.ts`. `src/admin/`, `src/admin-extensions/` and each `admin-shared/`
     import another domain through its `admin-shared` entry. Inside a domain, imports stay relative.
   - **Areas:** `src/api/`, `src/workflows/`, `src/modules/`, `src/lib/`, `src/admin/`,
     `src/admin-extensions/`.
   - **Changes:** about 750 import lines, by the count of "Current State and Evidence". Imports of one
     entry in a file join into one line. A commit of its own, with no other change.
   - **Verification:** `yarn typecheck`, `yarn typecheck:admin`, `yarn test:unit` and `yarn lint` pass.
     The diff of `lib/index.ts` changes only its paths.
   - **Verified:** 830 imports in 334 files. `yarn typecheck`, `yarn typecheck:admin`, `yarn lint`, and
     `yarn test:unit` with 244 suites and 1991 tests, pass. `lib/index.ts` exports the same 93 names as
     before, by the type checker on both versions. Its `export *` and `export type *` lines of single
     files became named lists, as a domain's entry exports more than the file did. On 2026-12-20.

4. **P3.4 - The lint rules keep the entries and `admin-shared/`**
   - **Outcome:** `yarn lint` refuses every path of the edge cases of "Domain entries" and of "The part a
     domain shares with the Admin". Tests are left out.
   - **Areas:** `packages/cms/eslint.config.ts`.
   - **Changes:** `no-restricted-imports` patterns beside the file's boundaries:
     - outside `lib/`: a path with `lib/<domain>/` followed by more of the path, except
       `lib/<domain>/admin-shared` itself
     - in `src/admin/` and `src/admin-extensions/`: a path into `lib/` other than
       `lib/<domain>/admin-shared`
     - in `lib/index.ts`: `./<domain>/` followed by more of the path
     - in `lib/`: one config per depth of the importing file, as a path's `../` count tells whether it
       leaves the domain. At each depth, a path that climbs out of the domain into another domain's
       folder, and a path to the file's own entry.
     - in `admin-shared/`: at each depth, a path that climbs out of the folder to anything but another
       domain's `admin-shared` entry or `src/shared/`

     `no-restricted-syntax` in `admin-shared/`:
     `ImportDeclaration[importKind="value"][source.value=/^@medusajs\//]`. Each config keeps
     `LEXICAL_BOUNDARY`.
   - **Verification:** `yarn lint` passes. Once, by hand, each refused path of the edge cases fails the
     rule, then is removed.
   - **Verified:** `yarn lint` passes. ESLint's `lintText`, on 42 paths at the paths of real files,
     refuses each path of the edge cases and allows each permitted one, tests included, on 2026-12-20.
     The Admin's boundary names the domains in `LIB_DOMAINS`, as `src/admin/lib/` is a folder of the
     Admin's own. After the commit, the HTTP tests (15 suites, 323 tests), the module tests (5 tests),
     `yarn test:unit` (244 suites, 1991 tests) and `yarn test:admin` (54 tests) pass. The user's
     `yarn build` and `yarn pack:check` pass, and no file of the built Admin holds `@medusajs/framework`:
     of Medusa it imports `admin-sdk`, `dashboard`, `icons`, `js-sdk` and `ui`. On 2026-12-20.

### Phase 4

1. **P4.1 - The architecture section**
   - **Outcome:** `packages/cms/AGENTS.md` has an "Architecture" section, as "Architecture section"
     says.
   - **Areas:** `packages/cms/AGENTS.md`, the main spec's "Architecture", `CONTRIBUTING.md`.
   - **Changes:** write the section. The main spec keeps a link and the decisions, and `CONTRIBUTING.md`
     links to the section. The file's rule on `src/shared/`, its "Project Structure" and its "Plugin
     Contract", which names `src/lib/config/types/`, follow the levels of R9 and the moved paths.
   - **Verification:** `yarn format:check` passes, and each path and function the section names exists.
   - **Verified:** `packages/cms/AGENTS.md` has 140 lines. Each of the 26 functions and constants and each
     path the section names exists, by a grep over `src/`. The table of domains follows the imports
     between them. `yarn format:check` passes, on 2026-12-20.

## Short Tracker

- `done` - Phases 1 to 4
- `deferred` - Phases 1 and 3 / exit gate: the user's check in a linked host, in the main spec's
  Implementation Order

## Short Changelog

- 2026-12-18 - Q1 to Q4 answered as recommended (R1 to R4).
- 2026-12-19 - The media routes' middleware joins Phase 1, the counts follow the code of
  sub-store-query-flow, and `build-collection-relations` keeps its file under the 300-line limit.
- 2026-12-19 - Domain entries join as Phase 3 (R4 changed), the architecture section moves to Phase 4,
  and the whole sub-spec ships in one pull request (R8) (user).
- 2026-12-20 - A file sits where its code can run, and the code the Admin shares with the server moves
  to `admin-shared/` (R9) (user).
- 2026-12-20 - Approved for implementation, which starts once sub-store-query-flow is merged (user).
- 2026-12-20 - `service/` comes before `document/` (R10). The small helpers of `media-provider/` go to its
  `utils/` (R11), and Phase 3 goes in one commit (R12) (user).
- 2026-12-20 - R6 changed for good: each named helper keeps a file of its own, and P2.3 gives the 13
  helpers their files back (user).
- 2026-12-20 - Done. The check in a linked host moves to the main spec's Implementation Order, and the
  change ships without a changeset, as no route, answer or option changes (user).
