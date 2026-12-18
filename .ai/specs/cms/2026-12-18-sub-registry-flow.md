# Registry Data Flow

**Date:** 2026-12-18
**Status:** review
**Task:** MOS-72
**Area:** backend
**Related:** [main-spec](./2026-11-04-main-spec.md), D6,
[sub-config-start-check](./2026-11-21-sub-config-start-check.md),
[sub-relations](./2026-11-22-sub-relations.md),
[sub-table-prefix](./ended/2026-12-06-sub-table-prefix.md),
[sub-lib-structure-review](./ended/2026-11-21-sub-lib-structure-review.md)

> Folder: `.ai/specs/cms/`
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
- The files it changes follow the new helper rule of `codee-ts-code-conventions`: a helper that one file
  calls stays in that file, not exported.
- `packages/cms/AGENTS.md` gets an "Architecture" section that shows a reader the path from the config
  to a step, the Admin and the store.

## Problem

Four things make the path from the config to a step hard to follow:

1. **The registry is a hidden singleton.** `getRegistry` keeps it, or its error, in a module-level `let`,
   apart from the service that has the config it is built from. Nine step tests load their step again
   through `jest.isolateModules` to start from an empty registry, as `get-cms-document.unit.spec.ts` does.
2. **A step reaches the registry twice.** 12 steps call both `getRegistry(container)` and
   `getCollection(container, slug)`, and `getCollection` reads the same registry again.
3. **The shared values travel as positional arguments.** `prepareRegistry` works out `fieldDefaults`,
   `translationNs`, `maxDepth`, the area model, and the configs of every block and collection. Then it
   passes them one by one: `prepareCollection` takes 7 arguments and `prepareBlock` 5. A new shared value
   changes every signature on its way down.
4. **A reader opens many files to follow one function.** Every helper has a file of its own and is
   exported, even when one file calls it. `lib/` has 355 files of 34 lines on average, and 256 of its
   functions are exported against 15 private ones. Nothing tells the entry of a domain from its details.

## Current State and Evidence

- `src/modules/cms/service.ts` - `CmsModuleService` keeps the `config` option and returns it from
  `getConfig()`, a synchronous method with the lint rule `@medusajs/service-methods-must-be-async` turned
  off.
- `src/modules/cms/index.ts` - the module's loader `validateConfigTables` stops the start when a table
  starts with `mostra_` ([sub-table-prefix](./ended/2026-12-06-sub-table-prefix.md)). It stays as it is.
- `src/lib/registry/container/` - `getRegistry` (`get-registry.ts`) keeps the registry or its error and
  logs the error once under `LOG_PREFIX`. `buildRegistry` throws `UNEXPECTED_STATE` without a config.
  `getCollection` throws `NOT_FOUND` for an unknown slug. `getMediaProvider` throws `NOT_ALLOWED` without
  a media provider and creates the provider with the caller's container.
  [sub-lib-structure-review](./ended/2026-11-21-sub-lib-structure-review.md), "Deviations kept", left them
  impure until the registry moves into the CMS module.
- 20 steps call `getCollection`, 19 call `getRegistry`, and 5 call `getMediaProvider`. The 5 middlewares
  in `src/api/middlewares/` call `getCollection` or `getRegistry`. 13 test files mock the container's
  `CMS_MODULE` with `getConfig`.
- `src/lib/registry/definition/prepare-registry.ts` - builds the shared values and passes them to
  `prepareBlock` (`lib/block/prepare-block.ts`) and `prepareCollection`
  (`lib/collection/definition/prepare-collection.ts`), one argument each. `prepareRegistry` is the only
  caller of both.
- `main-spec.md`, "Architecture" - a folder of `lib/` imports only the folders before it: `config/`
  first, `registry/` after `block/` and `collection/`. A type that `block/` and `collection/` read
  therefore cannot live in `registry/`.
- `@medusajs/modules-sdk`, `src/loaders/utils/load-internal.ts:300-319` in Medusa's repository - a
  module's container registers the app's `logger`, so the service can log as `getRegistry` does today.
- `codee-medusa-backend-conventions`, `references/workflows-and-steps.md`, "Where data is read and
  written" - a middleware that reads no data, such as a token checked against its module's options, runs
  no workflow. A middleware that reads the registry from the service is that case.
- `codee-ts-code-conventions`, `references/code-layout.md`, "When a helper leaves its unit" - today a
  named helper goes to a file of its own beside its caller, even with one consumer. A change prepared in
  codee-skills on 2026-12-18 keeps such a helper in its caller's file, not exported, until a second file
  calls it or the file would pass 300 lines. "Code that predates these rules" brings a unit to the rules
  when a task changes it, and leaves the rest.
- Helpers that only the changed units call, by an import count over `src/` on 2026-12-18:

  | File | Lines now | Takes in, as private helpers |
  |---|---|---|
  | `registry/definition/prepare-config-context.ts` (new) | - | `prepare-max-depth` (17), `validate-max-depth` (14), `validate-translation-ns` (25) |
  | `registry/definition/prepare-registry.ts` | 122 | `validate-id-prefixes` (52), `validate-media-provider-fields` (43) |
  | `collection/definition/prepare-collection.ts` | 213 | `store/list-store-columns` (20), `singleton/validate-first-save-columns` (22), `definition/build-ids-key-relations` (26) |
  | `block/prepare-block.ts` | 77 | `validate-block-areas-key` (19), `validate-block-fields` (25), `validate-block-relation` (35), `prepare-block-sections` (47), `validate-block-section-keys` (25) |

  `collection/store/__tests__/list-store-columns.unit.spec.ts` tests a helper that turns private.
  `registry/definition/validate-table-names.ts` keeps its file, as the module's loader calls it too.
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
  - Each package has an `AGENTS.md` with "Using this package", "Architecture", "Development" and
    "Gotchas", in at most 150 lines. `packages/modules/order/AGENTS.md` walks through an order change in
    four steps, with the names of the functions and files.

## Target Behavior

- A host, an editor and a storefront see no change: every route answers as before, a config error
  answers with the same message, and the registry is still built on the first CMS request.
- A step or a middleware reads the registry through `CmsModuleService`, and no file of `lib/` reads the
  container.
- `prepareRegistry` gives the error messages it gives today, for every config the unit tests cover.
- A reader of `packages/cms/AGENTS.md` finds the path from the config to a step, the Admin and the
  store in one section.

## Proposed Solution

### Decisions

User, 2026-12-18, on the recommendations of the review of the draft:

- **R1. This sub-spec moves the registry into the CMS module, built on the first request.**
  [sub-config-start-check](./2026-11-21-sub-config-start-check.md) keeps the start check alone and
  depends on this sub-spec: it builds the registry at start, through the service's
  `__hooks.onApplicationStart` or a loader. A change of behavior stays apart from a change without one.
  Rejected: MOS-14 takes the move as well, which would ship the move and the new start behavior as one
  change.
- **R2. The service's methods are async.** Medusa's lint rule wants async service methods, and every
  caller, a step or a middleware, is already async. Rejected: synchronous methods, each with the rule
  turned off, as `getConfig()` does.
- **R3. The 19 functions of `lib/document/` that take the whole `Registry` keep their type.** The type
  changes no flow. Rejected: `Pick<Registry, "area" | "blocks" | "maxDepth">` in this sub-spec.
- **R4. No `index.ts` per domain here.** It changes every import of `lib/`, and it waits for a check
  that `export *` keeps the storefront's bundle of `shared/` free of code it does not use. A later
  sub-spec decides it. Rejected: domain entries in this sub-spec.
- **R5. One context for the preparation.** `prepareRegistry` builds a `ConfigContext` once, as Payload
  sanitizes a config once and Medusa's Index Module passes its shared values as one object. Rejected:
  a class that holds the values, which would put state in `lib/`, whose functions are pure.
- **R6. The units this sub-spec changes follow the new helper rule.** The rest of `lib/` follows it
  when a task changes it.
- **R7. An "Architecture" section in `packages/cms/AGENTS.md`,** in the shape of Medusa's package
  files. The main spec's "Architecture" and `CONTRIBUTING.md` link to it, so the topic has one source.

### Data flow

```
options.config
  └─ CmsModuleService.getRegistry(): on the first call, prepareRegistry(config), kept on the instance
       └─ prepareRegistry(config)
            context = prepareConfigContext(config)
            blocks[slug] = prepareBlock(entry, context.areaModel, context) for each block
            collections[slug] = prepareCollection(entry, context, blocks) for each collection
            prepareRoutes, then the checks of the registry as a whole
step:        const { registry, collection } = await cms.getCollection(input.collection)
middleware:  await req.scope.resolve<CmsModuleService>(CMS_MODULE).getCollection(slug)
media step:  const provider = await cms.buildMediaProvider(container)
```

### Files after the change

```
modules/cms/service.ts                       getRegistry, getCollection, buildMediaProvider
lib/config/types/config-context.ts           new: the ConfigContext type, readable by block/ and collection/
lib/registry/
  container/                                 removed, with its 3 tests
  definition/prepare-config-context.ts       new: builds the context, keeps 3 helpers private
  definition/prepare-registry.ts             keeps validate-id-prefixes and validate-media-provider-fields private
  definition/validate-table-names.ts         stays: the module's loader calls it too
lib/collection/definition/prepare-collection.ts   (config, context, blocks), keeps 3 helpers private
lib/block/prepare-block.ts                   (config, areaModel, context), keeps 5 helpers private
```

A merged file is about 150 to 240 lines. Each moved helper keeps its name and its JSDoc.

### Architecture section

The section has at most 150 lines with the rest of `packages/cms/AGENTS.md`:

- the path from the config to the registry, a step, the Admin's projection and a store read, as the
  data flow above
- the layers of `lib/` in their order, moved from the main spec's "Architecture"
- the paths of a save and of a read, the save's moved from the file's "Project Structure"

### Alternatives Considered

- **A class `CmsRegistry` in `lib/` with methods `getCollection` and `getBlock`:** it holds the same data
  as the plain `Registry`, adds an instance to the pure layer, and a step still has to find it.
- **The registry registered in the app's container by a loader:** a module's loader registers into the
  module's own container, not the app's, so a step could not resolve it by key.
- **Each step keeps `getRegistry(container)` and the module-level state moves to the service behind it:**
  it keeps two calls per step and the hidden accessor that sub-lib-structure-review recorded.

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
  areaModel?: ModelDescription       // the area model's description, none without areas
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
  context: ConfigContext,
  blocks: Record<string, RegistryBlock>
): PreparedCollection
```

`prepareRegistry(config: Config): Registry` keeps its signature. `prepareRegistry` also keeps the area
model's `RegistryAreaModel`, which the registry returns, beside the context.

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

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A step still imports a removed accessor | medium | workflows | `yarn typecheck` fails on the import | none |
| A moved helper changes an error message | medium | registry | `prepare-registry*.unit.spec.ts` pass unchanged | none |
| A test mocks `getConfig` and the step now calls `getCollection` | low | tests | one test helper builds the service's mock from a config | none |
| This sub-spec and sub-relations change the same files | medium | `collection/`, steps | Phase 1 starts once the current phase of sub-relations is merged | a rebase of the steps' imports |

**Rollout:** a patch release of the plugin, as no route, answer or option changes. A host needs no step.

**Rollback:** revert the pull request. No data, table or option depends on it.

## Dependencies

- The current phase of [sub-relations](./2026-11-22-sub-relations.md) merged, as it changes
  `lib/collection/store/` and `list-cms-documents.ts`.
- The helper rule of `codee-ts-code-conventions`, merged in codee-skills and installed here with
  `npx skills update`, before Phase 2.

## Acceptance Criteria

- [ ] `src/lib/registry/container/` does not exist, and `grep -rn "getRegistry(container\|getCollection(container\|getMediaProvider(" src` finds nothing.
- [ ] No step test uses `jest.isolateModules` to reset the registry.
- [ ] `prepareBlock` takes 3 arguments and `prepareCollection` 3, and the context type is in `lib/config/types/`.
- [ ] Each file this sub-spec changes exports one function, keeps the helpers only it calls private, and has under 300 lines.
- [ ] `prepare-registry*.unit.spec.ts` and the HTTP tests of `integration-tests/http/cms/` pass unchanged.
- [ ] `packages/cms/AGENTS.md` has an "Architecture" section, and the main spec and `CONTRIBUTING.md` link to it.
- [ ] `yarn lint`, `yarn typecheck`, `yarn format:check` and `yarn test:unit` pass at the root.

## Phasing

### Phase 1 - The registry in the CMS module

**Goal:** steps and middlewares read the registry through the service, and the module-level state is
gone. A host runs as before.

**Prerequisites:** the current phase of sub-relations merged.

**Exit gate:** the gate of AGENTS.md passes, and the HTTP tests of `integration-tests/http/cms/` pass on
the user's yes. In a linked host, the Admin's collections, a document's page and a store read work.

### Phase 2 - One context for the preparation

**Goal:** `prepareBlock` and `prepareCollection` take the context, and the changed files keep their
private helpers.

**Prerequisites:** Phase 1, and the helper rule installed from codee-skills.

**Exit gate:** the gate passes, and `prepare-registry*.unit.spec.ts` pass unchanged.

### Phase 3 - The architecture section

**Goal:** a reader finds the plugin's data flow in `packages/cms/AGENTS.md`.

**Prerequisites:** Phase 2, so the section names the final functions.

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

2. **P1.2 - A test helper for the service's mock**
   - **Outcome:** a step test builds the container's `CMS_MODULE` from a config in one call.
   - **Areas:** `src/lib/__tests__/fixtures` or the folder `codee-medusa-testing` names for shared test
     helpers.
   - **Changes:** a helper returns `{ getConfig, getRegistry, getCollection, buildMediaProvider }`
     built on `prepareRegistry(config)`.
   - **Verification:** used by the tests of P1.3.

3. **P1.3 - Steps read the registry through the service**
   - **Outcome:** the 25 steps call the service, and their tests mock it with the helper of P1.2.
   - **Areas:** `src/workflows/cms/steps/`, `src/workflows/cms/steps/__tests__/`.
   - **Changes:** `getRegistry(container)` and `getCollection(container, slug)` become one
     `await cms.getCollection(slug)` or `await cms.getRegistry()`. `getMediaProvider(container)` becomes
     `await cms.buildMediaProvider(container)`. `jest.isolateModules` leaves the 9 tests that reset the
     registry.
   - **Verification:** `yarn test:unit` passes, and no step test uses `jest.isolateModules` for the
     registry.

4. **P1.4 - Middlewares read the registry through the service**
   - **Outcome:** the 5 middlewares of `src/api/middlewares/` resolve the service from `req.scope`.
   - **Areas:** `src/api/middlewares/`.
   - **Changes:** the call to `getCollection` or `getRegistry` becomes the service's method.
   - **Verification:** the HTTP tests of `admin-cms-collections.spec.ts`, `admin-cms-documents.spec.ts`
     and `store-cms-documents.spec.ts`, on the user's yes.

5. **P1.5 - The accessors are removed**
   - **Outcome:** `src/lib/registry/container/` and its 3 tests are gone.
   - **Areas:** `src/lib/registry/container/`, the main spec's "Architecture".
   - **Changes:** delete the folder. The main spec says that the CMS module holds the registry.
   - **Verification:** the grep of "Acceptance Criteria" finds nothing, and the gate passes.

### Phase 2

1. **P2.1 - The context is built once**
   - **Outcome:** `prepareConfigContext(config)` returns the `ConfigContext`, and `prepareRegistry` calls
     it.
   - **Areas:** `src/lib/config/types/config-context.ts`,
     `src/lib/registry/definition/prepare-config-context.ts`,
     `src/lib/registry/definition/prepare-registry.ts`.
   - **Changes:** the type goes to `config/types/`. The function takes the code that builds the shared
     values out of `prepareRegistry`, with `prepareMaxDepth`, `validateMaxDepth` and
     `validateTranslationNs` as its private helpers. Their files are deleted.
   - **Verification:** `prepare-registry*.unit.spec.ts` pass unchanged.

2. **P2.2 - `prepareBlock` and `prepareCollection` take the context**
   - **Outcome:** the signatures of "Contracts".
   - **Areas:** `src/lib/block/prepare-block.ts`, `src/lib/collection/definition/prepare-collection.ts`,
     `src/lib/registry/definition/prepare-registry.ts`.
   - **Changes:** each reads the shared values from the context. `prepareRegistry` passes the context.
   - **Verification:** `yarn typecheck` and `prepare-registry*.unit.spec.ts` pass unchanged.

3. **P2.3 - The changed files keep their private helpers**
   - **Outcome:** the helpers of the table in "Current State and Evidence" move into their callers, not
     exported, and their files are deleted.
   - **Areas:** `src/lib/block/`, `src/lib/collection/definition/`, `src/lib/collection/store/`,
     `src/lib/collection/singleton/`, `src/lib/registry/definition/`.
   - **Changes:** each helper keeps its name and its JSDoc, above its caller.
     `list-store-columns.unit.spec.ts` becomes cases of a test of `prepareCollection`.
   - **Verification:** each changed file has under 300 lines, `grep -rn "export const" <file>` finds one,
     and the gate passes.

### Phase 3

1. **P3.1 - The architecture section**
   - **Outcome:** `packages/cms/AGENTS.md` has an "Architecture" section, as "Architecture section"
     says.
   - **Areas:** `packages/cms/AGENTS.md`, the main spec's "Architecture", `CONTRIBUTING.md`.
   - **Changes:** write the section. The main spec keeps a link and the decisions, and `CONTRIBUTING.md`
     links to the section.
   - **Verification:** `yarn format:check` passes, and each path and function the section names exists.

## Short Tracker

- `pending` - Phase 1 / P1.1, once the current phase of sub-relations is merged
- `pending` - Phase 2, once the helper rule is installed from codee-skills

## Short Changelog

- 2026-12-18 - Q1 to Q4 answered as recommended (R1 to R4).
