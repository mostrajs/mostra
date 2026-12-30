# Admin tests in a browser

These tests open the Admin of the plugin's test app in Chromium and edit documents as an editor does. They
check what the editor sees and the body of each save. CI runs them on a pull request that
changes a form.

## Run them

You need Docker. Install Chromium once, at the repository's root:

```bash
yarn workspace @mostrajs/cms playwright install chromium
```

Then start the test database at the root, and run the tests in `packages/cms/`:

```bash
yarn test:db:up                   # at the root
cd packages/cms
yarn test:admin                   # every scenario
yarn test:admin singletons        # one group
yarn test:admin slug              # one file
yarn test:admin --headed          # in a browser you can see
yarn test:admin --list            # the list of the scenarios, without running them
yarn test:admin:report            # the report of the last run
```

`yarn test:db:down`, at the root, stops the database and frees port `5432`.

## What a run does

1. `app/start-app.sh` drops the database `mostra_cms_admin_test`, creates it again, runs the migrations and
   adds one Admin user. It works inside the test container, so it touches no other database.
2. The script starts the test app at `http://localhost:9200`. Medusa serves the CMS's Admin from `src/admin`, and
   loads the other packages and the entries of the CMS from their builds. After a change of one of those, run
   `yarn build` at the root first, or keep `yarn dev` running.
3. `scenarios/sign-in.setup.ts` signs in once and keeps the session for every scenario.
4. The scenarios run one at a time, as they share the database. A failed one is not run again.
5. Playwright stops the app.

## What a run leaves

Everything goes to `.output/`. Git ignores the folder, and each run replaces the report.

| Path | Holds |
|---|---|
| `.output/report/` | the report: every scenario with its steps, its spec, a screenshot and a trace |
| `.output/results/` | the files the report shows |
| `.output/session.json` | the signed-in session |
| `.output/uploads/` | the files the scenarios uploaded, which the next run removes |
| `.output/vite/` | the packages Vite prepared for the Admin, kept between runs, so the first run is slower |

A trace replays a scenario click by click, with the page and the requests at each moment. Open it from the
report.

## In CI

`.github/workflows/admin-tests.yml` runs every scenario on a pull request that changes the code of
`@mostrajs/admin-ui` or `@mostrajs/rich-text-lexical`, the Admin of the CMS, or these tests. For any other change,
such as one of a workflow that saves documents, run it by hand: on GitHub, open **Actions**, **Admin tests** and
**Run workflow**, and pick the branch.

When a scenario fails, the run keeps the report for 7 days. Download `admin-tests-report` from the page of the run,
unpack it, and open it in `packages/cms/` with `yarn playwright show-report <folder>`.

## The folder

| Path | Holds |
|---|---|
| `playwright.config.ts` | how the tests run |
| `app/` | the test app: its start, its address and user, the config of its forms, what its Admin adds to Vite, in `extensions/` the component it registers as a host does, and in `media-provider/` the provider that can be searched |
| `scenarios/lists/` | how a list is edited: in a drawer, on a page, with drafts, and what its new document starts with |
| `scenarios/singletons/` | how a singleton is edited: by section, in a drawer or on a page, or on one page, and the addresses of its sections |
| `scenarios/fields/` | how a field of one type is edited, such as files and rich text, and a component of the host |
| `scenarios/saving/` | the rules of a save that hold in every form: what it sends, the slug, the validation scopes, the check as the editor types |
| `utils/api/` | what prepares a scenario through the Admin API: a document created or changed |
| `utils/page/` | what an editor does on a page, and the saves the page sends |

The test app runs on the `Test*` models of `integration-tests/modules/test-content/`. `buildAdminConfig` changes
the layout of some of their forms and the media provider for these tests alone, so the unit and the HTTP tests
keep theirs. The library lists the files uploaded in the same run, so a scenario of it uploads its own and searches for
them.

## Write a scenario

**Where it goes.** A file holds one subject, and one or more scenarios of it.

| What you have | What you do |
|---|---|
| another case of a rule that has a file | add a `test` to the file |
| a new feature | add a file to the group it belongs to |
| a rule that works in another way now | change its scenario |
| a feature that is gone | delete its scenario or its file |

A subject about one type of field goes to `fields/`, and one about one kind of form to `lists/` or `singletons/`. A rule that holds in every form goes to
`saving/`. Add a group only when a scenario fits none.

**What it is called.** Names follow what the config and the docs promise, such as `validationScope`, drafts or a
singleton. They name no file of `src/`, no test collection and no spec.

- A file is named after its subject: `validation-scopes.spec.ts`.
- A `test` says the rule it checks: "a tab with validationScope is saved once all of it is emptied".
- A `test.step` says what the editor does or sees: "empty both of its fields".

**Which spec it comes from.** The `annotation` of a `test.describe` names the sub-spec and its decisions, such as
`sub-section-edit-mode, E15`. The report shows it. Write the sub-spec's name without its date, its path or `.md`,
as a closed sub-spec moves to `ended/`. To find it, search `.ai/specs/` for the name.

**What it holds.**

- Each scenario creates its own documents with `createDocument`, so it can run alone. There is no seed.
- A singleton has one document for the whole run, and it cannot be deleted. One file alone writes to a
  singleton, and its first scenario holds the first save.
- `saveDocument` clicks the button and returns the body the form sent. Compare the whole body with `toEqual` when
  the rule is about what is sent.
- A scenario that expects no save also checks the error the editor sees. Without it, the scenario would pass in a
  form that does nothing at all.
- The app does not serve the uploaded files, so their previews stay empty. A scenario checks a file's name and the
  saved id, not its picture.
- A scenario of a fix fails without the fix. Take the fix out for a moment, run the scenario and see it fail, as one
  that passes both ways guards nothing.
- Its documents have titles that no other scenario uses, as the scenarios share the database.
- Elements are found by their role and label, as an editor finds them, and never by a class.

## When the plugin changes

A change of how a form behaves changes its scenario in the same pull request. To find the scenarios of a config
key, search this folder for the key, such as `validationScope`.

When a scenario fails, first decide which of the two is right. A rule that changed on purpose changes the scenario.
Anything else is a bug in the form. Never loosen a check only to make it pass.
