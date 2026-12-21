# Config Start Check

**Date:** 2026-11-21
**Status:** done
**Task:** MOS-14
**Area:** backend
**Related:** [main-spec](../2026-11-04-main-spec.md),
[sub-lib-structure-review](./2026-11-21-sub-lib-structure-review.md),
[sub-registry-flow](./2026-12-18-sub-registry-flow.md)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-11-21-sub-config-start-check.md`

## TLDR

Today the plugin checks a host's config when the first CMS request builds the registry. A host with an
invalid config starts, and every CMS route then answers with the same error. With this sub-spec, a loader
of the CMS module builds the registry when Medusa starts: an invalid config, or none, stops the start, and
the service holds the registry the loader built. Every check stays an error. Warnings wait for the first
check that needs one, in a shape this sub-spec fixes. A last phase moves the config checks that files
of other verbs throw into `validate-` helpers.

## Problem

`CmsModuleService.getRegistry()` builds the registry on its first call and keeps it, or its error, for
the life of the process. A host whose config breaks a rule starts, and learns of it from the first
request to the CMS: the Admin opening **Mostra**, a storefront read, or a workflow of the plugin. A
broken deploy looks healthy until someone uses the CMS.

Twelve files of `src/lib` throw a config error themselves, though their verb is not `validate-`. The
verb table of `codee-ts-code-conventions` gives checks to `validate-`, and `prepare-` runs them and holds
no check of its own.

## Current State and Evidence

- `packages/cms/src/modules/cms/service.ts:90` - `this.registry_ ??= this.buildRegistry_()`. The service
  builds the registry on the first `getRegistry()` and keeps it, or the error with one log line, for
  every later call. Its constructor only keeps `options.config` (line 68). `getConfig()` returns
  `Config | undefined` (line 77), and `prepare-cms-old-versions.ts:23` reads `versions.maxPerDocument`
  from it.
- `packages/cms/src/modules/cms/index.ts:13` - the module runs one loader, `validateConfigTables`, which
  checks only that no table of the config starts with `mostra_`. `prepareRegistry` runs the same check
  (`prepare-registry.ts:72`).
- `src/lib` throws a config error through `buildConfigError` at about 172 places, all on the path of
  `prepareRegistry`: `field/` 51, `collection/` 42, `layout/` 27, `registry/` 21, `area/` 12, `config/` 7,
  `block/` 5, `media/` 4 and `model/` 3. No check warns.
- `validateConfig(config)` (`lib/registry/definition/validate-config.ts`) runs `prepareRegistry` and
  returns nothing. A host calls it in a unit test
  ([docs/getting-started.md](../../../../packages/cms/docs/getting-started.md), "Testing the config").
- `docs/getting-started.md`, "Config errors", says the plugin checks the config at the first call and
  logs `[cms] The CMS config is invalid: <where>: <problem>` once.
- `packages/cms/src/modules/cms/__tests__/create-cms-version.integration.spec.ts` runs
  `moduleIntegrationTestRunner` without `moduleOptions`. The runner runs the module's loaders: Medusa
  skips them only with `migrationOnly` or `schemaOnly` (`load-internal.js:195-212`).
- `@medusajs/modules-sdk` 2.22.7:
  - `dist/loaders/utils/load-internal.js:484-503` - a loader that throws unregisters its module, and
    Medusa logs "Loaders for module ... failed". `dist/loaders/module-loader.js:13-16` throws the error
    on, so Medusa does not start.
  - `load-internal.js:500` - the loader's error goes to the log through `stringifyCircular`, which
    copies an error's enumerable keys only (`@medusajs/utils` `dist/common/stringify-circular.js`). A
    `MedusaError`'s message is not one of them. `module-loader.js:15` logs the message next: "Could not
    resolve module: Custom: mostra_cms. Error: Loaders for module Custom: mostra_cms failed: <message>".
    A custom module's label is `Custom: <key>` (`dist/loaders/register-modules.js:41`).
  - `load-internal.js:261-267` - the service is built with `localContainer.cradle`, the container the
    loaders receive. A value a loader registers there reaches the service's constructor.
  - `dist/medusa-module.js:354` - Medusa builds the service at start, in `resolveLoadedModule`, which
    catches nothing (lines 322-333).
  - `dist/medusa-module.js:25-40` - `onApplicationStart` catches the error of every module's hook and
    drops it ("The module should handle this and log it"). A hook cannot stop the start.
  - `load-internal.js:195-204` - with `migrationOnly`, a module registers its `__joinerConfig` and runs
    no loader.
- `@medusajs/medusa` 2.22.7 `dist/commands/db/migrate.js:115-127` runs `db:migrate:scripts` after the
  migrations, in a child process. `dist/commands/db/run-scripts.js:28,78` loads the whole app there,
  loaders included, and the command exits with an error when that step fails.
- How Medusa checks at start:
  - `@medusajs/framework` `dist/config/config.js:49-54` - `ConfigManager.rejectErrors` throws in
    production and logs a warning elsewhere.
  - `modules-sdk/dist/loaders/module-provider-loader.js:43` - a provider's `static validateOptions`
    runs before its registration. `@medusajs/payment-stripe` `dist/core/stripe-base.js:14-22` throws
    without `apiKey`, and warns once without `webhookSecret`.
- Files that throw a config error with a verb other than `validate-`:

  | File | What it checks |
  |---|---|
  | `lib/registry/routes/prepare-route-entries.ts` | An entry's `key` is text, and no other entry of the page has it |
  | `lib/registry/routes/prepare-entry-table.ts` | The entry names a collection, and not a singleton |
  | `lib/registry/routes/prepare-singleton-entry.ts` | A singleton's entry leaves the table options out |
  | `lib/registry/routes/prepare-route-label.ts` | A route with several collections has a `label` |
  | `lib/registry/routes/prepare-list-entry.ts` | `position` is `main` or `side` |
  | `lib/registry/routes/push-route-level.ts` | `routes` is a list |
  | `lib/registry/routes/utils/list-route-entries.ts` | A route's `collections` is a list of one at least |
  | `lib/field/definition/utils/find-field-column.ts` | The name is a column of the model |
  | `lib/area/model/find-area-model.ts` | The `mostra_areas` and `mostra_area` relations reach one model |
  | `lib/area/model/utils/find-area-relation.ts` | The model has its relation to the area model |
  | `lib/layout/sections/prepare-field-sections.ts` | `admin.sections` is a list of one at least |
  | `lib/config/prepare-config-value.ts` | Rewords the error a host's text function throws |

## Target Behavior

- **An invalid config** stops Medusa's start. The log shows `[cms] The CMS config is invalid:
  <where>: <problem>`, as today, and then Medusa's own lines.
- **A plugin registered without a config** stops the start with the error a CMS route answers today:
  "The CMS plugin was registered without a config".
- **A valid config** starts as today. The log shows `[cms] The CMS config is valid: <n> collections,
  <n> block types`. No request builds the registry: every request, the first included, reads the one
  the loader built.
- **`medusa db:migrate`** runs the schema migrations whatever the config holds. Its scripts step loads the
  app and fails on an invalid config, as any start does. So does every other command that loads the
  app, such as `medusa user` and `medusa exec`.
- **`validateConfig`** behaves as today.
- **What only a request can check** stays at run time: a save's schemas, the `validate` route, a host's
  `server*` rules, and checks against stored data.
- **Every config check** of `src/lib` runs in a `validate-` helper, or in a `get-` that throws when what
  it takes is missing, with its message unchanged.

## Proposed Solution

### Decisions

- **D1. Two kinds of finding.** An error stops the start. A warning is logged, and the app starts.
  (user, 2026-11-21)
- **D2. Every check there is today stays an error.** A warning is a new check, for a config that works
  but looks like a mistake. (user, 2026-11-21)
- **D3. The check runs at start as far as it can, and at run time for the rest.** (user, 2026-11-21)
- **D4. A loader builds the registry, and the service holds it.** The loader runs `prepareRegistry` and
  registers the registry in the module's container. The service reads it in its constructor and keeps
  no build of its own. It replaces the `__hooks.onApplicationStart` this spec named before
  (sub-registry-flow, R1), which cannot stop the start. (user, 2026-12-21)
- **D5. No config is an error at start.** (user, 2026-12-21)
- **D6. The scripts step of `db:migrate` may fail on an invalid config.** The schema migrations run
  whatever the config holds. A host can pass `--skip-scripts`. (user, 2026-12-21)
- **D7. No warning in this sub-spec.** The one candidate that held up, a block type no area allows,
  breaks nothing, and a mechanism without a warning is code ahead of its need. `validateConfig` keeps its
  contract until the first warning comes. (user, 2026-12-21)
- **D8. The shape of the first warning.** When a check needs one, it follows these rules, which the
  main spec carries as D43 (user, 2026-12-21):
  - The rule stays in the `validate-` that checks its input, which returns its warnings as
    `codee-ts-code-conventions` says. A warning has the format of a config error: `<where>: <problem>`.
  - The `prepare-` that calls it pushes them to a `warnings` list of `ConfigContext`, made by
    `prepareConfigContext`.
  - `prepareRegistry` returns `{ registry, warnings }`. The loader logs each warning under `LOG_PREFIX`,
    and `validateConfig` returns `{ warnings }`.
  - A `validate-` knows neither the list nor the logger.
- **D9. Every config check runs in a `validate-` helper.** The files in the table above hand their checks
  to helpers of their folder, with the messages unchanged. `find-field-column` and `find-area-relation`
  must find what they look for, so they become `get-field-column` and `get-area-relation`.
  `prepare-config-value` keeps its `try`, as it checks no rule: it rewords the error a host's text
  function throws. The refactor is the last phase of this sub-spec, not a sub-spec of its own, though it
  changes no behavior. This is an exception to R1 of sub-registry-flow: both phases concern the config
  checks `prepareRegistry` runs. (user, 2026-12-21)
- **D10. The loader logs the config's error under `LOG_PREFIX`.** It logs `[cms] <message>` with its
  `logger`, as the service does today, and then throws the error on. Medusa's first line drops a
  `MedusaError`'s message, and the docs name the `[cms]` line. On a valid config it logs, at `info`,
  that the config is valid, with the number of its collections and block types. The line is the
  loader's, not the service's: the loader runs once at start, while the steps' tests build the service
  too. (user, 2026-12-21)

### Flow at start

```
medusa-config.ts        the host's config, in the plugin's options
loader registerRegistry prepareRegistry(options.config), then the registry into the module container,
                        or at an error a [cms] log line and the throw that stops the start
CmsModuleService        constructor keeps the registry, getRegistry() returns it
step, middleware        await cms.getCollection(slug), as today
```

`getRegistry()` stays `async`, so no step, route or middleware changes.

### Alternatives Considered

- **`__hooks.onApplicationStart`:** Medusa drops a hook's error (`medusa-module.js:25-40`), so an
  invalid config would start.
- **Building the registry in the service's constructor:** a throw there stops the start too. Medusa keeps
  start work in loaders and service constructors to their dependencies, and a loader's failure gets
  Medusa's own log line.
- **A loader that only checks:** the service would build the registry a second time, and keep a cached
  error that an invalid config can no longer reach.
- **A warning for a block type no area allows, with the mechanism of D8:** deferred by D7.
- **Warnings gathered after the registry is built:** a second walk over the config, rejected for D8's
  single pass.
- **`ConfigManager`'s split, an error in production and a warning elsewhere:** a config the registry
  cannot be built from fails in every mode, so the split protects nothing.
- **Medusa's log lines alone:** the first drops a `MedusaError`'s message, and the docs name the
  `[cms]` line (D10).
- **Payload:** `buildConfig` sanitizes the config once, when the app loads it, and the registry takes
  that shape (the analysis in `.ai/specs/references/local/`, 1.1 and 1.3). D4 builds it once too, at
  start. The analysis does not cover how Payload reports a problem, so the log and the warnings follow
  Medusa's own start checks.

## Contracts

- **Plugin options:** unchanged. `config` is now required for Medusa to start. It stays optional in
  `CmsModuleOptions`, as Medusa passes the options untyped, and the loader refuses a start without it.
- **`getConfig()`:** keeps its type, `Config | undefined`. Its JSDoc says a started app always has a
  config.
- **`validateConfig`:** unchanged. Its JSDoc says the plugin reports a problem at start.
- **Store and Admin routes, workflows and events:** unchanged.
- **Start:** a host whose config breaks a rule, or that registers the plugin without one, no longer
  starts. The changeset says so under **Behaviour changes**.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A config breaks a rule | The log shows `[cms] The CMS config is invalid: <where>: <problem>`, then Medusa's "Could not resolve module: Custom: mostra_cms" with the same message, and Medusa does not start | Unit test of the loader |
| The plugin has no `config` | The log shows `[cms] The CMS plugin was registered without a config`, and Medusa does not start | Unit test of the loader |
| A table starts with `mostra_` | Medusa does not start, with today's message | Unit test of the loader, from the test of `validateConfigTables` |
| A valid config | The registry is built once at start, and every request reads it | Unit test of the service, a module integration test |
| `medusa db:migrate` with an invalid config | The schema migrations run, the scripts step fails | Inspection of `migrate.js` and `run-scripts.js`, as in Current State |
| `medusa user` or `medusa exec` with an invalid config | Fails, as the start does | Follows from the loader, which every command that loads the app runs |
| `yarn dev` restarts | The loader builds the registry again | The user's check in a linked host |
| A host's unit test calls `validateConfig` | Throws at the first problem, as today | The unit test of `validateConfig` |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A host runs with a broken config, and does not start after the upgrade | medium | Host's deploy | The changeset's **Behaviour changes**, and `validateConfig` in the host's tests | The host fixes the config before it deploys |
| The start takes longer | low | Start | `prepareRegistry` reads the config in memory, without the database or the network | None worth measuring |
| A loader error hides behind Medusa's generic line | low | Logs | The loader's own `[cms]` line (D10), and Medusa's second line carries the message | None |

**Rollout:** one release. The changeset names the change under **Behaviour changes**, and its bump is set
when it is written (SDLC.md). After the release, a docs PR rewrites "Config errors" and "Testing the
config" of `docs/getting-started.md`: the plugin checks the config at start, not at the first call.

**Rollback:** revert the release. Nothing is stored.

## Dependencies

- `sub-registry-flow`, done: the registry is held by the CMS module's service.

## Acceptance Criteria

- [x] An invalid config, or none, stops Medusa's start, and the log shows the error's message under
      `[cms]`.
- [x] A valid config starts, and no request builds the registry.
- [x] `validateConfig` throws at the first problem and returns nothing, as today.
- [x] No file of `src/lib` but a `validate-` or a `get-` helper calls `buildConfigError`,
      `prepare-config-value` apart.
- [x] Every config error's message is unchanged.

## Phasing

### Phase 1 - The registry built at start

**Goal:** a loader builds the registry, an invalid config or none stops the start, and the service holds
the registry.

**Prerequisites:** None.

**Exit gate:** the gate passes, the module and HTTP integration tests below pass, and the user starts a
linked host with a valid config and with a broken one.

### Phase 2 - Config checks in `validate-` helpers

**Goal:** every config check runs in a `validate-` helper, or in a `get-` that must take what it looks
for, with no change of behavior.

**Prerequisites:** Phase 1 done. Phase 2 is the last phase (D9).

**Exit gate:** the gate passes with every existing test unchanged in its messages.

## Implementation Plan

### Phase 1

1. **P1.1 - The loader builds and registers the registry**
   - **Outcome:** Medusa's start builds the registry and stops on an invalid config or none.
   - **Areas:** `packages/cms/src/modules/cms/loaders/`, `packages/cms/src/modules/cms/index.ts`,
     `packages/cms/src/modules/cms/__tests__/create-cms-version.integration.spec.ts`
   - **Changes:** `loaders/register-registry.ts` throws `UNEXPECTED_STATE` "The CMS plugin was
     registered without a config" without `options.config`, runs `prepareRegistry`, and registers the
     result as `registry` with `asValue` in the module's container. At an error it logs
     `${LOG_PREFIX} ${message}` with its `logger`, and then throws the error on (D10). It replaces
     `validateConfigTables` in `index.ts`. `validate-config-tables.ts` and its test are deleted, and
     their cases move to the new loader's test. `create-cms-version.integration.spec.ts` passes
     `moduleOptions: { config: buildTestConfig() }`, from
     `integration-tests/modules/test-content/cms-config`, as the runner runs the loader. The JSDoc of
     `validateConfig` says the plugin reports a problem at start.
   - **Verification:** a unit test of the loader: a valid config registers the registry. A broken
     config, a `mostra_` table and no config each throw their message and log it under `[cms]`.
     `yarn test:unit`.
   - **Verified:** the loader's unit tests and `yarn test:unit` pass (agent, 2026-12-21).

2. **P1.2 - The service holds the registry**
   - **Outcome:** `CmsModuleService` keeps the loader's registry, and builds nothing.
   - **Areas:** `packages/cms/src/modules/cms/service.ts`, `packages/cms/AGENTS.md`,
     `packages/cms/src/workflows/cms/steps/__tests__/utils/build-test-cms-module.ts`
   - **Changes:** the constructor reads `registry` from its dependencies. `getRegistry()` returns it
     and stays `async`. `BuiltRegistry`, `buildRegistry_` and the kept error go. The JSDoc of
     `getConfig()` says a started app always has a config, and its type stays. The line of
     `CmsModuleService` in the "Architecture" section of `packages/cms/AGENTS.md` says the service holds
     the registry the loader built. `buildTestCmsModule`, which builds the service for the steps'
     tests, passes it the registry of its config.
   - **Verification:** `service.unit.spec.ts` builds the service with a registry. `getRegistry`,
     `getCollection` and `buildMediaProvider` answer from it. The four tests of the first-call build
     and its kept error go. `yarn test:unit`, `yarn typecheck`, `yarn lint`, `yarn format:check`.
   - **Verified:** `yarn test:unit`, `yarn typecheck`, `yarn lint` and `yarn format:check` pass (agent,
     2026-12-21).

3. **P1.3 - The app starts on the loader's registry**
   - **Outcome:** the test app and a linked host run on the registry the loader built.
   - **Areas:** `packages/cms/src/modules/cms/__tests__/create-cms-version.integration.spec.ts`,
     `packages/cms/integration-tests/http/cms/admin-cms-collections.spec.ts`
   - **Changes:** none past the `moduleOptions` of P1.1, a check of the app as it starts.
   - **Verification:** the two test files above, run after the user's yes (AGENTS.md, "Policy"). The
     user starts a linked host under `yarn dev` with its config, then with one rule broken.
   - **Verified:** `create-cms-version.integration.spec.ts` (5 tests) and `admin-cms-collections.spec.ts`
     (10 tests) pass (agent, 2026-12-21). The first host starts under `yarn dev` with its config,
     stops with an error with a route slug `Bad-Slug`, and starts again once the slug is restored
     (user, 2026-12-21).

### Phase 2

1. **P2.1 - The route checks move to `validate-` helpers**
   - **Outcome:** no file of `registry/routes/` but a `validate-` helper throws a config error.
   - **Areas:** `packages/cms/src/lib/registry/routes/`
   - **Changes:** each check moves to a helper of its own file in `registry/routes/`, which its file
     calls:
     - `prepare-route-entries.ts` to `validate-route-entry-key.ts`
     - `prepare-entry-table.ts` to `validate-entry-collection.ts`
     - `prepare-singleton-entry.ts` to `validate-singleton-entry.ts`
     - `prepare-route-label.ts` to `validate-route-label.ts`
     - `prepare-list-entry.ts` to `validate-entry-position.ts`
     - `push-route-level.ts` to `validate-route-list.ts`

     `utils/list-route-entries.ts` checks and returns what it matched, so it becomes
     `validate-route-entries.ts` in `registry/routes/`. The move is a commit of its own, before the
     edit (AGENTS.md, "keep a moved file recorded as a rename").
   - **Verification:** the existing tests of `prepareRoutes` pass with their messages unchanged. Each
     new helper has a unit test of its rule. `yarn test:unit`, `yarn typecheck`, `yarn lint`.
   - **Verified:** the tests of `prepareRoutes` pass unchanged, and each of the seven helpers has a unit
     test. `yarn test:unit`, `yarn typecheck`, `yarn lint` and `yarn format:check` pass. Git records the
     move as a rename together with its edit, so it needs no commit of its own (agent, 2026-12-21).

2. **P2.2 - The field column is taken, not found**
   - **Outcome:** `getFieldColumn` returns the column or throws, as `get-` does.
   - **Areas:** `packages/cms/src/lib/field/definition/utils/find-field-column.ts` and its callers
   - **Changes:** the file becomes `get-field-column.ts` and its export `getFieldColumn`. The rename is
     a commit of its own, before the callers change.
   - **Verification:** the existing tests pass unchanged. `yarn test:unit`, `yarn typecheck`.
   - **Verified:** `yarn test:unit` and `yarn typecheck` pass. Git records the rename together with its
     edit (agent, 2026-12-21).

3. **P2.3 - The sections check joins `validateOwnSections`**
   - **Outcome:** `prepareFieldSections` holds no check of its own.
   - **Areas:** `packages/cms/src/lib/layout/sections/prepare-field-sections.ts`,
     `packages/cms/src/lib/layout/sections/validate-own-sections.ts`
   - **Changes:** the check that `admin.sections` is a list of one at least opens
     `validateOwnSections`, which `prepareFieldSections` already calls first.
   - **Verification:** the existing tests pass with the message unchanged. A new unit test of
     `validateOwnSections` covers the rule. `yarn test:unit`, `yarn lint`, `yarn format:check`.
   - **Verified:** `validateOwnSections` has a unit test, and `yarn test:unit`, `yarn lint` and
     `yarn format:check` pass (agent, 2026-12-21).

4. **P2.4 - The area relation is taken, and the area model's one target validated**
   - **Outcome:** `getAreaRelation` returns the relation or throws, as `get-` does, and `findAreaModel`
     holds no check of its own.
   - **Areas:** `packages/cms/src/lib/area/model/find-area-model.ts`,
     `packages/cms/src/lib/area/model/utils/find-area-relation.ts`, a new
     `packages/cms/src/lib/area/model/validate-area-targets.ts`
   - **Changes:** `utils/find-area-relation.ts` becomes `utils/get-area-relation.ts` and its export
     `getAreaRelation`. The rename is a commit of its own, before its caller changes. The check that
     the relations reach one model moves to `validateAreaTargets(relations)`, which `findAreaModel`
     calls before it returns the model.
   - **Verification:** the existing tests of `prepareRegistry` pass with the messages unchanged.
     `validateAreaTargets` has a unit test of its rule. `yarn test:unit`, `yarn typecheck`, `yarn lint`.
   - **Verified:** `validateAreaTargets` has a unit test, and `yarn test:unit`, `yarn typecheck` and
     `yarn lint` pass. Git records the rename together with its edit. No file of `src/lib` but a
     `validate-` or a `get-` helper calls `buildConfigError`, `prepare-config-value` apart (agent,
     2026-12-21).

## Short Tracker

- `done` - Phases 1 and 2
- `deferred` - Rollout: the docs PR that rewrites "Config errors" and "Testing the config", in the main
  spec's Implementation Order

## Short Changelog

- 2026-12-21 - The registry is built by a loader, not by `onApplicationStart`. No warning yet, and its
  shape fixed. Phase 2 added for the config checks outside `validate-` helpers.
- 2026-12-21 - Phase 2 stays the last phase (D9), the loader logs under `[cms]` (D10), and the first warning's shape goes to the main spec as D43.
- 2026-12-21 - The loader also logs a valid config under `[cms]` (D10).
- 2026-12-21 - Done. The change ships as a patch, and the docs PR moves to the main spec's Implementation Order.
