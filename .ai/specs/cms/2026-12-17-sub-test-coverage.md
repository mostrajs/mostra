# Test Coverage of the Admin and Its Routes

**Date:** 2026-12-17
**Status:** review
**Task:** MOS-71
**Area:** tooling | admin
**Related:** [main-spec](./2026-11-04-main-spec.md), D41 and D42, [sub-admin-browser-tests](./ended/2026-12-15-sub-admin-browser-tests.md), B1 to B8, [sub-test-content](./ended/2026-12-21-sub-test-content.md)

## TLDR

The browser tests cover the save of a form and the singletons well. They cover no table, no file, no editing of
rich text and no extension of a host. The HTTP tests cover the routes closely, but miss a few rules the server
checks. This sub-spec sorts the browser scenarios into groups with one rule for choosing a group. Then it adds
the missing tests on every layer in five phases, first those where an editor can lose content.

The tests run on the models of `sub-test-content`, which has every column and shape they need. No behavior of
the plugin changes.

## Problem

- The README of the browser tests has three groups: `lists/`, `singletons/` and `saving/`. `saving/` has 31 of
  the 53 scenarios. It has become the place for everything that fits nowhere else, such as how a select is
  cleared.
- A new scenario about a field, a block or a publish has no clear place.
- Nothing shows which parts of the Admin have no scenario, or which rules of the server have no HTTP test.

## Current State and Evidence

Paths are written from `packages/cms/`, and scenario files from `integration-tests/admin/scenarios/`. Model
names are those of `sub-test-content`.

- `integration-tests/admin/README.md` - the groups and where a scenario goes. Its text on `saving/` names what a
  save sends, the slug and the validation scopes. The folder also has files on fresh values, locked forms, selects
  and comboboxes.
- 53 scenarios and the sign-in: 12 in `lists/`, 10 in `singletons/` and 31 in `saving/`.
- `integration-tests/http/cms/` - 267 HTTP and workflow tests in 15 files. Every route of `src/api/` and every
  workflow has one.
- The unit tests in `src/` build configs of their own for each shape of the layout, areas with `minRows` and
  `maxRows`, validation scopes, options hooks and field components. No part below lacks a unit test.
- What the browser tests cover, compared with `docs/user-guide/`, `docs/admin.md`, `docs/forms.md` and
  `docs/field-components.md`:

  | Part of the Admin | Covered | Not covered |
  |---|---|---|
  | **Content**, breadcrumbs, child pages | - | all of it |
  | A list's table | a row opens its page or its drawer | search, filters, sorting, pages, empty table, a row's menu |
  | A new document | the form by its address, defaults | **Create** and **Cancel**, the question about unsaved changes |
  | Singletons | cards, drawer, pages, addresses, first save | a rule over two sections, a relation on a card, the least number of blocks |
  | Fields | text, number, select, combobox, slug | media, rich text, relationship, date, switch, `text_list`, a refused URL, a taken slug |
  | Layout of a form | tabs, a group | a row, a collapsible |
  | Blocks | add, change, move down, ids | remove, blocks in a block, a type no longer allowed |
  | Saving | changed scopes, validation scopes, lock, fresh values | errors of the server, a failed request |
  | Publishing | publish, unpublish, discard, restore, a stale save | a refused publish, a stale publish, the view of a version, **Show more** |
  | Extensions of a host | - | options hooks, field components, widgets |

- Rules the server checks that no HTTP test reaches:

  | Rule | Where it is checked |
  |---|---|
  | An area holds at least `minRows` and at most `maxRows` blocks | `src/api/middlewares/verify-document-body.ts`, `src/lib/document/admin-shared/schema/add-area-count-rules.ts` |
  | A `url` field refuses an address it does not take | `src/lib/field/admin-shared/schema/build-value-schema.ts`, `validateUrl` |
  | A select takes only its options, and a combobox at most `max` values | `build-value-schema.ts`, `buildOptionSchema` |
  | A date field takes a date or an ISO date and time | `build-value-schema.ts` |
  | A searchable provider lists the library, by `q` and by type | `GET /admin/cms/media`, tested only with `FileMediaProvider`, which answers 400 |

- `src/lib/media-provider/file-media-provider.ts` - `FileMediaProvider` cannot be searched, so the test app never
  shows **Choose from library**.
- `@medusajs/utils`, `dist/common/define-config.js` - the default File Module stores files with
  `@medusajs/medusa/file-local`. Its `dist/services/local-file.js` writes to `static/` of the app's folder, unless
  `upload_dir` says otherwise. Git does not ignore `packages/cms/static/`.
- `docs/rich-text/index.md` - the Markdown view is the one built-in feature that is off by default.
- `@medusajs/medusa`, `dist/loaders/admin.js` - the options of `admin` in the config are spread over the loader's own
  `sources`. `@medusajs/admin-vite-plugin` imports `cell-renderers.tsx` of each source, and reads its widgets.
- **Inference:** `admin.sources` in `medusa-config.ts` adds a second Admin folder to the test app. Medusa's types do
  not name the key. P5.1 proves it before anything is built on it.
- `integration-tests/admin/utils/page/add-own-section-pages.ts` - a scenario may change the Admin's read of the
  collections. So a config the app does not have can be tested without a second app.

## Target Behavior

- Each scenario is in one of eight groups, and a short list of questions says which.
- The README names the docs page of each group, so a developer sees which part of the Admin a group covers.
- Each behavior in the tables of the plan has a test that passes, on the layer C10 gives it.
- A run changes no file that git tracks, and leaves no untracked file.

## Proposed Solution

- **C1. The groups (user, 2026-12-17).** They replace the three of B6. A file still has one subject, and names still
  follow the config and the docs.

  | Group | Its subject | Docs |
  |---|---|---|
  | `navigation/` | **Content**, child pages, breadcrumbs, the language | `docs/admin.md` |
  | `lists/` | a list's table, and how its document is created, edited and deleted | `docs/admin.md`, `docs/collections.md` |
  | `singletons/` | a singleton's cards, sections and addresses | `docs/collections.md` |
  | `fields/` | one type of field, or one part of a form's layout | `docs/fields.md`, `docs/forms.md` |
  | `blocks/` | the blocks of an area | `docs/blocks.md` |
  | `saving/` | the rules of a save that hold in every form | `docs/validation.md` |
  | `publishing/` | status, drafts and versions | `docs/drafts.md` |
  | `extensions/` | the code a host adds to the Admin | `docs/options/hooks.md`, `docs/field-components.md`, `docs/admin.md` |

  Phase 1 has six of them. `navigation/` comes in Phase 4 and `extensions/` in Phase 5, as a group is added with its
  first scenario, never empty.
- **C2. The first question that fits gives the group (user, 2026-12-17).** The groups describe different things, so a
  scenario may fit two. The questions go from the narrowest subject to the widest:

  1. Is the rule about code of a host? `extensions/`.
  2. Is it about one type of field, or one part of the layout? `fields/`.
  3. Is it about blocks alone? `blocks/`.
  4. Is it about a status, a draft or a version? `publishing/`.
  5. Is it about a save in every form? `saving/`.
  6. Is it about one kind of collection? `lists/` or `singletons/`.
  7. Is it about finding a page? `navigation/`.

  The rule a scenario checks decides, not the element it clicks. Clearing a combobox is about a combobox, so it goes
  to `fields/`. A combobox locked during a save is about the lock, so it stays in `saving/`.
- **C3. One file alone writes to a singleton.** This rule of B4 wins over C2. So the refused first save, the relation
  on a card, and the least number of blocks are in the files of `site_settings` and `product_settings`.
- **C4. Withdrawn (user, 2026-12-21).** The models of `sub-test-content` have the columns it added.
- **C5. A run keeps its files in `.output/uploads/`.** With `MOSTRA_ADMIN_TESTS`, `medusa-config.ts` gives the File
  Module `file-local` with that folder for public and private files. `start-app.sh` empties the folder, as it does
  the database. The app does not serve the folder, so previews stay empty. A scenario checks the file's name and the
  saved key, not the picture.
- **C6. The failure of a request is made in the browser.** `page.route` answers a save, an upload or the live check
  with an error. The server stays as it is, and the scenario shows what the editor sees.
- **C7. A bug that a test finds is reported, not fixed here.** The test stays, marked with `test.fail()` in a
  scenario or `it.failing` in an HTTP or a unit test, and a comment that names the bug. The user decides when it is
  fixed, and the fix removes the mark.
- **C8. The bugs already known get their tests with their fixes.** These are the save blocked after a failed live
  check, the form lost after a failed read, and **Unpublish** that drops unsaved changes. The pull request that fixes
  one adds its tests.
- **C9. The extensions of the test app are in a second Admin folder.** `integration-tests/admin/extensions/` has
  `cell-renderers.tsx` and `widgets/`, as a host's `src/admin/` has. `medusa-config.ts` names both folders in
  `admin.sources`. Nothing of it is in `src/`, so nothing of it is published.
- **C10. Each behavior is tested on the layer its rule is in (user, 2026-12-21).** By `codee-medusa-testing`, a rule
  of a route or a workflow gets an HTTP test in `integration-tests/http/`, a pure function a unit test, and what the
  editor sees a browser scenario. A behavior with a rule on the server and a form gets both: the HTTP test checks
  the rule, and the scenario checks that the form shows it. A step that adds a browser scenario names the HTTP or
  unit test the same behavior needs, or says that one exists.
- **C11. The test app's provider lists the library.** `TestMediaProvider` extends `FileMediaProvider` with `list`,
  and both configs of the test app name it. The answer 400 of a provider that cannot be searched moves to the unit
  test of the step that gives it.
  - Rejected: `TestMediaProvider` in the Admin's config alone. The route that lists the library would have no HTTP
    test.

### Alternatives Considered

- **A group for each page of the user guide:** its page on documents covers the form, saving, publishing and the
  history, so most scenarios would be in one group.
- **Groups by kind of collection alone:** a rule that holds in every form would be repeated, or put in one of them by
  chance.
- **Groups by the folders of `src/`:** each refactor would move the tests. B6 rejects such names too.
- **One phase for each group:** the loss of content would wait for the tables and the menus.
- **A sub-spec for the HTTP and the unit tests alone:** the same behavior would be planned twice, once for its
  form and once for its route.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A document of another scenario is in the table a scenario reads | The scenario searches for its own title first, so it counts its own rows | P3.1 |
| An upload leaves files behind | They are in `.output/uploads/`, which git ignores, and the next run empties it | P2.1 |
| The check of a value waits 400 ms, and a save is faster | The scenario answers the check itself, so the save always reaches the server | P2.4 |
| `admin.sources` does not load the second folder | Phase 5 stops at P5.1, and the user decides. Phases 1 to 4 do not depend on it | P5.1 |
| A widget of the tests shows on the pages of other scenarios | It returns `null` outside its own collection | P5.4 |
| `TestMediaProvider` keeps records of another run | Its records are in memory, and each run starts a new app | P4.3 |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A run takes much longer, so it is run less often | medium | tests | a phase reports how long its run took, and the README shows how to run one group | the whole run stays before each pull request of the Admin |
| A scenario passes now and then only | high | tests | each phase passes twice in a row, and no scenario waits for a fixed time | a slow machine may still need a longer timeout |
| A change of the test app breaks tests of other groups or layers | medium | tests | a step that changes the config runs the whole `yarn test:admin` and the HTTP tests | none |

**Rollout:** a pull request for each phase. No changeset, as a host sees no change.

**Rollback:** a phase is reverted on its own.

## Dependencies

- [sub-test-content](./ended/2026-12-21-sub-test-content.md) is closed first. Its models have every column and shape
  this sub-spec tests.
- The test database, `yarn test:db:up`.

## Out of Scope

- **Moving a paragraph with its handle.** Dragging inside the editor depends on positions in pixels, so the scenario
  would fail now and then. A walkthrough in a host checks it.
- **How the Admin looks.** The test app generates every Tailwind class the plugin uses, and a host does not.
- **The browser tests in CI.** B5 stays: a person or an agent runs them.
- **A second test of a rule already tested,** such as the checks of every rich text node or the order of nested
  blocks on the server. A browser scenario checks that the form is connected to them.

## Acceptance Criteria

- [ ] Every scenario file is in the group that C2 gives it, and the README has the groups and the questions.
- [ ] The tests of every phase pass, the scenarios twice in a row.
- [ ] After a run, `git status --short` shows no change made by the run.
- [ ] Each part in the tables of "Current State and Evidence" has a test on the layer of C10, or a reason in
      "Out of Scope".
- [ ] Each bug a test found is reported to the user, with its test marked.

## Phasing

### Phase 1 - The groups

**Goal:** every scenario of today is in its group, and a developer knows where the next one goes.

**Prerequisites:** `sub-test-content` closed.

**Exit gate:** `yarn test:admin` passes with the same 53 scenarios and the sign-in. The gate passes.

### Phase 2 - Where an editor can lose content

**Goal:** blocks, files, refused saves and refused publishes have tests.

**Prerequisites:** Phase 1.

**Exit gate:** `yarn test:admin` passes twice in a row. The HTTP tests and the gate pass.

### Phase 3 - Everyday work

**Goal:** the table, the new document and every type of field have tests.

**Prerequisites:** Phase 2.

**Exit gate:** `yarn test:admin` passes twice in a row. The HTTP tests and the gate pass.

### Phase 4 - Finding content and its history

**Goal:** navigation, versions, the media library and the rest of the rich text editor have tests.

**Prerequisites:** Phase 3.

**Exit gate:** `yarn test:admin` passes twice in a row. The HTTP tests and the gate pass.

### Phase 5 - Extensions of a host

**Goal:** options hooks, field components and widgets have scenarios.

**Prerequisites:** Phase 3.

**Exit gate:** `yarn test:admin` passes twice in a row. The gate passes.

## Implementation Plan

The gate is `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check` and `yarn test:unit`. While a step
is written, the agent runs its files alone. Each new test is seen to fail once, with its expected value changed by
hand.

### Phase 1

1. **P1.1 - The scenarios move to their groups**
   - **Outcome:** `fields/`, `blocks/` and `publishing/` exist, and `saving/` has only the rules of a save.
   - **Areas:** `integration-tests/admin/scenarios/`.
   - **Changes:** no check of a scenario changes.

     | From | To |
     |---|---|
     | `saving/select`, `saving/combobox`, `saving/slug` | `fields/`, under the same names |
     | `lists/versions` | `publishing/versions` |
     | `lists/drafts`, without "a changed block is sent with its area and no field" | `publishing/drafts` |
     | that scenario, and "a new block keeps its id in the next save" of `saving/after-a-save` | `blocks/saving-blocks` |

     The scenarios added since 2026-12-17 get their groups from the questions of C2.
   - **Verification:** `yarn test:admin --list` shows the same titles as before. `git status --short` shows the moved
     files as renames.

2. **P1.2 - The README says where a scenario goes**
   - **Outcome:** the groups of C1 and the questions of C2 are in the README alone.
   - **Areas:** `integration-tests/admin/README.md`, "The folder" and "Write a scenario".
   - **Changes:** the table of the groups with their docs pages, the questions in order, and the rules of C6, C7 and
     C10. Only groups that exist are in the table.
   - **Verification:** a review with `codee-writing-style`. Each file of P1.1 gets its group from the questions.

### Phase 2

1. **P2.1 - Files of a run stay in its output**
   - **Outcome:** the test app takes uploads and leaves nothing in `static/`.
   - **Areas:** `medusa-config.ts`, `integration-tests/admin/app/start-app.sh`, the README's "What a run leaves".
   - **Changes:** C5.
   - **Verification:** after P2.3, `.output/uploads/` has the files and `static/` is empty.

2. **P2.2 - Blocks**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/blocks/`, `scenarios/singletons/`, `utils/page/`, `integration-tests/http/cms/`.
   - **Changes:** a helper beside `addOwnSectionPages` takes a block type out of an area in the Admin's read of the
     collections.

     | File | The tests |
     |---|---|
     | `blocks/saving-blocks` | a removed block is gone after the save, and the others keep their ids. A card added inside a card grid is saved under it. A card grid is removed with the blocks inside it |
     | `blocks/block-cards` | an area without blocks says so, and **Add block** offers each of its types. A closed card shows the text of its first text field. **Move up** is off for the first block, and **Move down** for the last |
     | `blocks/not-allowed-blocks` | a block whose type the area no longer takes says so, and can only be removed |
     | `singletons/product-settings` | the FAQ's page refuses a save without an item at the area, and the text's drawer saves apart from it |
     | HTTP `area-counts.spec.ts` | a save with fewer blocks than `minRows` or more than `maxRows` answers 400 at the area's path, in the product settings and in a product page, and writes nothing |

   - **Verification:** the files pass. The bodies of the saves are compared whole.

3. **P2.3 - Files**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/fields/media`, `utils/page/`, two small files in `integration-tests/admin/app/files/`.
   - **Changes:** the scenarios use the post's `gallery`, which takes three PNG or PDF files, and the `image` of an
     image with text. The HTTP tests of media fields and uploads exist.

     | File | The tests |
     |---|---|
     | `fields/media` | a chosen file is uploaded at the save, and its key is saved. A file dropped on the field is taken too. Files are moved and removed, and saved in their order. A full field takes no more. A file of another type is refused before the upload. After a failed upload the document is not saved, and the next save passes. After a save that fails past the upload, the next save does not upload the file again. A file in a block is saved with the block |

   - **Verification:** the file passes. The count of upload requests is checked where the scenario is about it.

4. **P2.4 - Refused and failed saves**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/saving/refused-saves`, `scenarios/singletons/edit-by-section`, `integration-tests/http/cms/`.
   - **Changes:** the post's title has a check only the server runs, "Use at least 3 characters". The rule of the
     site settings reads the title and the announcement, which are in two sections.

     | File | The tests |
     |---|---|
     | `saving/refused-saves` | an error of the server's own check shows while the editor types, and goes once the value is right. A save the server refuses keeps what was typed and shows the error at its field, and the tab that hides the field counts it. A save that fails with no error of a field says so and keeps the form, and the next save passes |
     | `singletons/edit-by-section` | a rule over two sections refuses the first save at its field, and creates no document |
     | HTTP `field-values.spec.ts` | a save answers 400 at the field's path to an address the menu link's `url` does not take, a layout the post's select does not list, more products than its `max`, and a date that is no date. Each writes nothing |

   - **Verification:** the files pass. The scenario of the singleton comes first in its file, as it needs no document yet.

5. **P2.5 - Refused publishes**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/publishing/`.
   - **Changes:** the HTTP tests of refused and stale publishes exist.

     | File | The tests |
     |---|---|
     | `publishing/refused-publish` | a publish without a required field is refused, and shows the field. One refused for a block opens the block's card. **Publish** waits while the form has unsaved changes, and says why |
     | `publishing/versions` | a publish, a discard and a restore after a colleague's save are each refused, and **Reload** opens the colleague's version |

   - **Verification:** the files pass, then the exit gate of the phase.

### Phase 3

1. **P3.1 - The table of a list**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/lists/`, `integration-tests/admin/app/utils/build-post-with-tabs.ts`.
   - **Changes:** the post's table filters by `featured` too, so both kinds of filter are there. The HTTP tests of the
     list route's search, filters, order and pages exist.

     | File | The tests |
     |---|---|
     | `lists/table` | the search finds a document, and says so when it finds none. The status and the fields filter the rows, and a reload keeps the filters. A column sorts both ways. The next page shows the rest of the rows. A list without documents says so. The table beside a singleton keeps its search apart in the address |
     | `lists/delete` | a row is deleted from its menu, and **Cancel** keeps it. A document deleted on its page leaves the list |
     | `lists/create-document` | **Create** opens the form, and **Cancel** closes it with nothing sent. Leaving a form with typed values asks first |
     | `lists/edit-in-drawer` | leaving a drawer with changed values asks first |

   - **Verification:** the files pass.

2. **P3.2 - The borrowed comboboxes get their own columns**
   - **Outcome:** **Topic** and **Audience** use the post's `topic` and `audiences`, and `cover` and `keywords` take
     back the fields of the shared config.
   - **Areas:** `build-post-with-tabs.ts`, `scenarios/fields/combobox`, `scenarios/saving/locked-form`.
   - **Changes:** the builder names the two columns of `sub-test-content`. The scenarios change the fields they use,
     not their checks.
   - **Verification:** the whole `yarn test:admin` passes.

3. **P3.3 - The types of fields and the layout**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/fields/`, `scenarios/singletons/edit-by-section`.
   - **Changes:** the fields and layouts come from `sub-test-content`: the post's `author_id`, `published_on`,
     `featured`, `keywords`, `cover` and `excerpt`, the menu link's `url`, the page's collapsible **Sharing** and
     `seo_title`, and the product page's row and group. The HTTP tests of these values exist, or come with P2.4.

     | File | The tests |
     |---|---|
     | `fields/slug` | a taken slug shows the error and offers a free one, which is saved. A slug that follows a title takes the free form by itself. A slug in another format is refused |
     | `fields/relationship` | an author's id is saved. An id of no document is refused at the field |
     | `fields/date` | a date is picked, saved and cleared |
     | `fields/switch` | a switch is saved on and off |
     | `fields/text-list` | texts are added and removed, and saved in their order |
     | `fields/url` | an address the field does not take is refused at the field |
     | `fields/media` | a field of one file takes a file, another one in its place, and none |
     | `fields/text-hints` | the counter of the excerpt shows the length beside the recommended one, and a longer text is saved. An empty SEO title shows the page's title and is saved empty |
     | `fields/layout` | a closed collapsible counts the errors of its fields and keeps their values. The fields of a row are side by side, and a group shows its label and description |
     | `singletons/edit-by-section` | a featured post is saved on the site settings' page, and its card shows the post's title |

   - **Verification:** the files pass.

4. **P3.4 - Writing rich text**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/fields/rich-text`.
   - **Changes:** the HTTP tests of rich text exist.

     | File | The tests |
     |---|---|
     | `fields/rich-text` | bold text, a heading and a list made with the toolbar are saved, and a reload shows them. Typed Markdown becomes formatting. A link is added, changed and removed, and an address the field does not take cannot be applied. **Undo** and **Redo** work. A text in a block is saved with the block |

   - **Verification:** the file passes, then the exit gate of the phase.

### Phase 4

1. **P4.1 - Navigation**
   - **Outcome:** the tests below.
   - **Areas:** a new `scenarios/navigation/`, the README.
   - **Changes:** the routes and their children come from `sub-test-content`. The HTTP test of the routes exists.

     | File | The tests |
     |---|---|
     | `navigation/content` | **Content** lists the top pages in the order of the config, and each opens its page |
     | `navigation/child-pages` | the authors and the tags are buttons of the posts' table. The product settings are a button of the product pages' table |
     | `navigation/breadcrumbs` | the breadcrumbs of a document name its page and the pages above, and lead back |
     | `navigation/language` | with the Admin in Polish, the pages and the plugin's texts in a form are in Polish |
     | `navigation/unknown-pages` | an address of no page and one of no document show the Admin's error page |

   - **Verification:** the files pass.

2. **P4.2 - Status and history**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/publishing/`.
   - **Changes:** the HTTP tests of versions exist.

     | File | The tests |
     |---|---|
     | `publishing/status` | the status and its note follow a publish, a new draft and an unpublish, on the page and in the table |
     | `publishing/history` | each version says what made it and which fields it changed. An older version shows its content, and **Back to latest** keeps what was typed. A restore waits while the form has unsaved changes. The latest version cannot be restored. **Show more** lists the versions past the first ten |

   - **Verification:** the files pass.

3. **P4.3 - The media library**
   - **Outcome:** C11, and the tests below.
   - **Areas:** a new `integration-tests/modules/test-content/test-media-provider.ts`, the test configs,
     `integration-tests/http/cms/admin-cms-media.spec.ts`, the unit test of the step that refuses an unsearchable
     provider, `scenarios/fields/media-library`.
   - **Changes:** the records `TestMediaProvider` uploaded are in a constant of its file, as the plugin creates a
     provider for each step. Memory is enough, as each run starts a new app.

     | File | The tests |
     |---|---|
     | HTTP `admin-cms-media` | `GET /admin/cms/media` lists the uploaded files, narrows them by `q`, and lists only the types it is asked for |
     | unit, the step's own | a provider without `list` is refused with the message the route answered |
     | `fields/media-library` | a file of the library is chosen and saved without an upload. The search narrows the files, and only the types the field takes are listed. The library opens over the form of a block, and **Cancel** changes nothing |

   - **Verification:** the files, `fields/media` and the HTTP tests pass.

4. **P4.4 - The views of the rich text editor**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/fields/rich-text-views`, `build-post-with-tabs.ts`.
   - **Changes:** the post's `body` gets `MarkdownViewFeature()` over the default features, in the Admin's config.

     | File | The tests |
     |---|---|
     | `fields/rich-text-views` | the full screen opens and closes with Escape, and keeps the text. A text changed as Markdown is saved as rich text. Pasted Markdown becomes formatting |

   - **Verification:** the file and `fields/rich-text` pass, then the exit gate of the phase.

### Phase 5

1. **P5.1 - The test app loads extensions**
   - **Outcome:** C9 works, proven by one widget on a page.
   - **Areas:** `medusa-config.ts`, `integration-tests/admin/app/build-vite-config.ts`, a new
     `integration-tests/admin/extensions/`.
   - **Changes:** `admin.sources` with `src/admin` and the new folder, when `MOSTRA_ADMIN_TESTS` is set. Vite looks for
     packages in the new folder too.
   - **Verification:** a widget of the folder shows on a route's page, and the whole `yarn test:admin` passes. If the
     folder is not loaded, the phase stops and the user decides.

2. **P5.2 - Options hooks**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/extensions/options-hooks`, `integration-tests/admin/extensions/`, `utils/api/`.
   - **Changes:** the extensions register the hook `post-authors`, and the post's `author_id` names it in the Admin's
     config. A helper creates a product through the Admin API. Another one changes the name of a hook or a component
     in the Admin's read of the collections.

     | File | The tests |
     |---|---|
     | `extensions/options-hooks` | a product is found, picked and saved by its id on a product page, and a reload shows its title. The hook of the host gives the authors. A hook that is not registered says so, and the rest of the form is saved |

   - **Verification:** the file passes.

3. **P5.3 - Field components**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/extensions/field-components`, `integration-tests/admin/extensions/`, `build-admin-config.ts`,
     a new `integration-tests/admin/app/utils/build-card-with-component.ts`.
   - **Changes:** a component edits both fields of the block `card`, under the labels they have today, so the
     scenarios of the footer stay as they are. It shows the document's title with `useDocumentValue`. The scenarios
     use a card inside a card grid of a post. The helper of P5.2 changes the component's name to one that throws, or
     to one nobody registered.

     | File | The tests |
     |---|---|
     | `extensions/field-components` | a component edits two fields, and both are saved. It follows the title as the editor types it. It is locked while a save runs. A component that throws and one that is not registered each say so, and the rest of the form is saved |

   - **Verification:** the file passes.

4. **P5.4 - Widgets**
   - **Outcome:** the tests below.
   - **Areas:** `scenarios/extensions/widgets`, `integration-tests/admin/extensions/widgets/`.
   - **Changes:** one widget for a route's page and one for a document's page. Each returns `null` outside the tags.

     | File | The tests |
     |---|---|
     | `extensions/widgets` | a widget of a route's page gets the route and its collections. A widget of a document's page gets the stored document, and not what the editor types |

   - **Verification:** the file passes, then the exit gate of the phase.

## Short Tracker

- `pending` - Phase 1 / P1.1: the scenarios move to their groups

## Short Changelog

- 2026-12-17 - Written: eight groups with one rule for choosing, and the missing scenarios in four phases.
- 2026-12-21 - Covers every layer on the models of `sub-test-content`, and C4 is withdrawn.
