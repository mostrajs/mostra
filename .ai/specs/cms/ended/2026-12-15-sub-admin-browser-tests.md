# Admin tests in a browser

**Date:** 2026-12-15
**Status:** done
**Task:** MOS-69
**Area:** tooling | admin
**Related:** [main-spec](../2026-11-04-main-spec.md), D41, [sub-section-edit-mode](./2026-12-15-sub-section-edit-mode.md)

## TLDR

Every change to the CMS's forms ends in a walkthrough that the user does by hand in a host. This sub-spec
adds `yarn test:admin`: Playwright opens the Admin of the plugin's own test app, edits documents as an
editor does, and checks the body of each save. Each run starts from a new, empty database.

Phase 1 proves the setup with one test. Phase 2 covers the walkthrough of changed scopes, P2.7 of
`sub-section-edit-mode`.

## Problem

- No test runs the Admin's forms. Unit tests cover the helpers, and HTTP tests cover the server. What a form
  sends after a click is checked by a person who reads the request in the browser.
- The first host has no list without drafts. So a row edited in a drawer, which `sub-section-edit-mode`
  asks to check, cannot be checked there without a change to its config.
- A walkthrough in a host changes its content, and the next one starts from different data.

## Current State and Evidence

Paths are written from `packages/cms/`, except those in `node_modules/`.

- `medusa-config.ts` - the test app the HTTP tests run. It loads the plugin's `src` and the test module. It
  sets no `databaseUrl`, so Medusa reads `DATABASE_URL`.
- `integration-tests/modules/test-content/cms-config.ts` - has every kind of collection a form edits:

  | Collection | Kind |
  |---|---|
  | `recipe` | a list with drafts and areas, edited on its page |
  | `tag` | a list without drafts, edited on its page |
  | `settings_link` | a list without drafts, edited in a drawer |
  | `settings` | a singleton edited in drawers |
  | `faq` | a singleton with areas, edited on its page |

  None has a tab with `validationScope`, and the `faq` holds its title and its questions in one section.
- `@medusajs/test-utils`, `dist/medusa-test-runner-utils/config.js` - turns the Admin off, so
  `medusaIntegrationTestRunner` cannot serve it.
- `@medusajs/utils`, `dist/common/get-resolved-plugins.js` - Medusa takes `src/admin` of the folder it runs in
  as the project's Admin. `@medusajs/medusa`, `dist/loaders/admin.js`, serves it from the source when
  `NODE_ENV` is `development`.
- `medusa start` in `packages/cms` serves the plugin's Admin with no build and no host. Checked on
  2026-12-15 with Medusa 2.22.7, in P1.1.
- `@medusajs/medusa`, `dist/commands/db/create.js` - `db:create` and `db:setup` write `DB_NAME` to the
  folder's `.env`, so the tests cannot use them. `db:migrate` does not create a database.
- `@medusajs/utils`, `dist/common/load-env.js` - a variable that is already set wins over the one in `.env`.
- `docker-compose.test.yml` at the root - the Postgres of the integration tests, in the container
  `medusa-plugin-cms-test-db`, on port 5432.
- `tsconfig.json` and `jest.config.js` - the build leaves out `integration-tests/`, and no Jest run matches
  `integration-tests/admin/`.

## Target Behavior

- With the test database up, `yarn test:admin` in `packages/cms` starts the app, runs the tests and stops the app.
- Each run starts from a new database with the migrations and one Admin user, and nothing else.
- A test creates the documents it needs through the Admin API, so its file shows what it starts from.
- A test checks what the editor sees and the body of the request a save sends.
- Every test leaves its steps, a screenshot and a trace in a report, which git ignores.

## Proposed Solution

- **B1. Playwright is a dev dependency of the plugin (user, 2026-12-15).** `@playwright/test` gives the
  runner, the sign-in kept between tests, and the start and stop of the app. It is not in the published package.
  - Rejected: the capture tool that records the demo. It takes pictures and clips for marketing, and it stays
    a separate tool. The tests take only its ideas: one sign-in kept in a file, and elements found by their
    role and label.
- **B2. The tests run on the plugin's test app (user, 2026-12-15).** It has the kinds of collections a form
  edits, on `Test*` models.
  - Rejected: a host. The plugin imports nothing from a project, and a test would change the host's content.
- **B3. A new database for each run, and no seed (user, 2026-12-15).** The Admin user is the only data every
  test shares.
  - Rejected: one seed for all tests. A change made for one test would break others.
- **B4. One test at a time.** The tests share one database and one app, so Playwright runs with one worker and
  no retries. A singleton's document cannot be deleted, so its first save can be tested once per run. One file
  alone writes to a singleton, and its first test is the first save.
- **B5. The run is manual, as the HTTP tests are.** It needs Docker and a browser. CI keeps the unit tests
  alone. The rule of `AGENTS.md` for `yarn test:integration:http` covers `yarn test:admin` too: the user runs
  it, or asks the agent to.

- **B6. A file holds one subject and one or more scenarios (user, 2026-12-15).** The files are in three groups:
  `lists/` and `singletons/` by the kind of form, and `saving/` for the rules that hold in every form. Names
  follow what the config and the docs promise, so a rewrite of the form's code changes none of them. The README of
  the folder holds the rules.
  - Rejected: a file per test collection. Its name, such as `recipe`, says nothing of what is checked.
- **B7. A scenario names the spec it comes from (user, 2026-12-15).** An annotation holds the sub-spec's name and
  its decisions, and the report shows it. It holds no path, as a closed sub-spec moves.
- **B8. A change of a form's behavior changes its scenario in the same pull request, and the tests pass before a
  pull request that changes the Admin (user, 2026-12-15).** CI does not run them, so a rule in `AGENTS.md` does
  what CI would.

### The start of the app

`integration-tests/admin/app/start-app.sh` does these steps in order, and stops at the first that fails:

1. Drops and creates the database `mostra_cms_admin_test`, with `dropdb --if-exists --force` and `createdb` inside
   the container. So no other Postgres is touched, and a container that is down stops the run.
2. Runs `medusa db:migrate --execute-all-links`.
3. Creates the Admin user with `medusa user`.
4. Runs `medusa start --host localhost --port 9200` in place of the script, so Playwright stops it. No other
   machine reaches the app, as the user's password is in the repository.

Vite looks for the packages of the whole Admin when the app starts (`app/build-vite-config.ts`). Otherwise it finds
those of the rich text editor when a page first opens it, and reloads the page in the middle of a test.

The script sets `DATABASE_URL`, `NODE_ENV=development` and `MEDUSA_BACKEND_URL=/`, so a local `.env` changes
none of them. The user's email and password are constants of the tests, as the database holds nothing real.

## Contracts

No change for a host. The package's `files` and `exports` stay as they are, so there is no changeset.

New for a developer, in `packages/cms/package.json`: the script `test:admin`, which takes Playwright's arguments,
such as a file name or `--headed`, and `test:admin:report`, which opens the report of the last run.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The test database is down | the run stops before any test, with Docker's error | P1.1 |
| Another Postgres answers on port 5432 | the migrations fail, as it has no `mostra_cms_admin_test` | none, the database's name is the guard |
| A run is stopped halfway | the next run drops the database and starts clean | P1.1 |
| A process already uses port 9200 | Playwright refuses to start, as it reuses no running app | P1.1 |
| The demo or a host runs at the same time | no effect, as the port and the database differ | P1.2 |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| The test app cannot serve the Admin | high | tooling | P1.1 checks it before any test is written. If it fails, the work stops and the user decides | none after Phase 1 |
| A test breaks when a label or a layout of the dashboard changes | medium | tests | elements are found by role and label, in helpers shared by the tests | a Medusa version bump may need a fix |
| A test passes, but the Admin looks broken in a host | medium | Admin | a short look in a host stays before a release. The test app generates every Tailwind class the plugin uses, and a host does not | appearance and a host's own config |

**Rollout:** a commit of its own, apart from the code of `sub-section-edit-mode`.

**Rollback:** the folder, the script and the dependency are removed. Nothing else depends on them.

## Dependencies

- The HTTP tests' database, `yarn test:db:up`.
- Phase 2 tests the code of P2.5 and P2.6 of `sub-section-edit-mode`. That sub-spec does not wait for this one:
  its walkthrough can still be done by hand.

## Acceptance Criteria

- [x] `yarn test:admin` passes twice in a row with no step between the runs.
- [ ] The run changes no file that git tracks, and leaves `.env` as it was. The agent may not read `.env`, so the
  user checks it.
- [x] A test fails when a save sends a field outside the changed scopes.
- [x] A row of a list edited in a drawer is covered.
- [x] `CONTRIBUTING.md` says how to run the tests and how to write one.

## Phasing

### Phase 1 - One test proves the setup

**Goal:** `yarn test:admin` edits a link in a drawer and checks what it sends.

**Prerequisites:** the user installs `@playwright/test` and its Chromium.

**Exit gate:** the test passes twice in a row. `yarn lint`, `yarn typecheck`, `yarn format:check` and
`yarn test:unit` pass.

### Phase 2 - The walkthrough of the changed scopes

**Goal:** the tests cover P2.7 of `sub-section-edit-mode`.

**Prerequisites:** Phase 1, and the code of P2.5 and P2.6 of `sub-section-edit-mode`.

**Exit gate:** every test passes, and so do the checks of Phase 1.

## Implementation Plan

### Phase 1

1. **P1.1 - The app starts with the Admin**
   - **Outcome:** the Admin of the test app opens at `http://localhost:9200/app`, with the CMS's routes.
   - **Areas:** `packages/cms/package.json`, a new `packages/cms/integration-tests/admin/` with `start-app.sh`
     and `playwright.config.ts`, `.gitignore`.
   - **Changes:** the dev dependency, the script `test:admin`, and the start of the app. The config waits for
     `/health`, reuses no running app, and keeps a screenshot and a trace of a failed test. It sits inside
     `integration-tests/`, as the build compiles a config beside `package.json`.
   - **Verification:** `yarn test:admin` starts the app and signs in. A second run starts clean. `git status`
     shows no change by the run.
   - **Verified:** 2026-12-15, the agent ran it four times in a row, and each run started clean. A container
     that is down and a busy port were not tried.

2. **P1.2 - A link edited in a drawer**
   - **Outcome:** the first test, and the helpers the next ones use.
   - **Areas:** in `packages/cms/integration-tests/admin/`, `sign-in.setup.ts`, `settings-link.spec.ts`, and a
     `utils/` folder with one helper per file.
   - **Changes:** the sign-in runs once through the login form, and its session is kept in a file git ignores. One
     helper creates a document through the Admin API, and one clicks **Save** and returns the body of the request.
     The test creates a link, opens its row, changes the label and saves. It checks the body, and the new label
     in the table.
   - **Verification:** `yarn test:admin` passes twice. With the expected body changed by hand, the test fails.
   - **Verified:** 2026-12-15, the last two runs pass. Without `url` in the expected body, the test fails and
     leaves a screenshot and a trace.

3. **P1.3 - How to run them**
   - **Outcome:** a developer runs the tests from the docs alone.
   - **Areas:** `CONTRIBUTING.md`, "Testing the CMS", and `AGENTS.md`, "Policy".
   - **Changes:** a section beside "Integration tests", and `yarn test:admin` in the rule of B5.
   - **Verification:** a review with `codee-writing-style`.

4. **P1.4 - The folder's layout and its README**
   - **Outcome:** B6 to B8: a developer finds a scenario by what it checks, and reads how a run went.
   - **Areas:** `packages/cms/integration-tests/admin/`, its new `README.md`, `AGENTS.md`, "Policy".
   - **Changes:** the folders `app/`, `scenarios/` and `utils/`, named steps in every test, the report, and the two
     rules of B8. `CONTRIBUTING.md` keeps a short text with a link to the README.
   - **Verification:** `yarn test:admin --list` shows the groups, and the report shows the steps and the spec.
   - **Verified:** 2026-12-15, the agent listed the groups.

### Phase 2

1. **P2.1 - The forms the tests need**
   - **Outcome:** the Admin tests have a form with a scope smaller than its section.
   - **Areas:** a new `packages/cms/integration-tests/admin/app/build-admin-config.ts`,
     `packages/cms/medusa-config.ts`, `app/start-app.sh`.
   - **Changes:** `buildAdminConfig` takes `buildTestConfig()` and lays out the recipe's first section in three
     tabs. **Basics** has the fields the other two leave. **Notes** has the required `notes`. **Kitchen** has
     `validationScope: true`, with `servings` and a required `status`, a select. The questions of the `faq`
     get a section of their own. `medusa-config.ts` uses the config when the script sets
     `MOSTRA_ADMIN_TESTS`. The shared config stays as it is, as unit and HTTP tests read its layouts. No model changes, so there is no migration.
   - **Verification:** the app starts and the recipe shows the three tabs. `yarn test:unit` passes unchanged.

2. **P2.2 - The scenarios of the changed scopes**
   - **Outcome:** each kind of form saves what `sub-section-edit-mode` says.
   - **Areas:** `packages/cms/integration-tests/admin/scenarios/`.
   - **Changes:** the scenarios of this table, beside the one of P1.2 in `lists/edit-in-drawer`.

     | File | The scenarios |
     |---|---|
     | `lists/edit-on-page` | a save of one section sends nothing of the other |
     | `lists/drafts` | a document is created, saved and published. A changed block is sent with its area and no field |
     | `singletons/edit-by-section` | a section on its own page and one in a drawer are saved alone, the first time too |
     | `singletons/section-addresses` | each section opens by its own address alone |
     | `singletons/edit-on-page` | a question is saved after the title without a reload, and alone |
     | `saving/changed-fields` | a second save without a reload sends only what changed since the first. A drawer saved without a change sends every field it shows |
     | `saving/slug` | an emptied slug follows the new title and is saved with it |
     | `saving/validation-scopes` | a tab without the key blocks a save of another tab, and counts its errors. An empty tab with the key does not. One filled in part blocks its save. One emptied whole is saved |

   - **Verification:** `yarn test:admin` passes twice.
   - **Verified:** 2026-12-15, the agent ran every scenario twice, the first time with an empty cache of Vite, and
     they passed.

## Short Tracker

- `done` - Phase 1
- `done` - Phase 2

## Short Changelog

- 2026-12-15 - Written: Playwright on the plugin's test app, a new database for each run and no seed.
- 2026-12-15 - The scenarios in three groups (B6), each naming its spec (B7), and the rules that keep them current (B8).
- 2026-12-15 - The status of the recipe is a select again, as a select can be emptied with **Clear**.
- 2026-12-17 - Done: all 50 tests passed before the release of 0.4.0. The user's check of `.env` goes to the main spec's Implementation Order.
