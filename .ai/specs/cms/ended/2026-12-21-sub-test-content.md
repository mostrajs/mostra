# Test Models in the Shapes of a Host's Content

**Date:** 2026-12-21
**Status:** done
**Task:** MOS-74
**Area:** tooling
**Related:** [main-spec](../2026-11-04-main-spec.md), [sub-test-coverage](../2026-12-17-sub-test-coverage.md), B2 of [sub-admin-browser-tests](./2026-12-15-sub-admin-browser-tests.md)

## TLDR

The plugin's tests run on recipes, tags and an FAQ. No host edits such content, so a new case needs columns
that fit no recipe, as the comboboxes the Admin's test app borrows show. This sub-spec builds the test content once, in the
shapes of a store's CMS as the first host has it: posts and their authors and tags, pages, product pages,
settings, and blocks such as a hero and a card grid.

Today's models are renamed, and every unit, HTTP and browser test keeps its checks. The models the coverage of
`sub-test-coverage` needs are added beside them, without tests of their own. That sub-spec tests them, on
every layer.

No behavior of the plugin changes.

## Problem

- The test domain is unlike any host's. `build-recipe-with-tabs.ts` turns the recipe's `cover` and `labels`
  into comboboxes called **Serving dish** and **Taste**, as no recipe has a column for them.
- `sub-test-coverage` needs a file field, a `text_list`, a product, a row, a group, child pages and the
  least number of blocks. On recipes, each one is a column or a route that no host would have.
- A test on recipes does not read like an editor's work, so a reader has to translate it to a host's content.

## Current State and Evidence

Paths are written from `packages/cms/`.

- `integration-tests/modules/test-content/models/` - nine `Test*` models. Besides their fields, they carry cases
  the tests rely on:
  - `TestRecipe`: a searchable title, a slug unique among live rows, a not-nullable `notes`, a `difficulty` enum
    with a default, a host's own `status` beside `mostra_status`, the columns `extra` and `metadata` with no
    field, a relation to itself, a `manyToMany` to `TestTag`, and a relation from `TestSettings`.
  - `TestTag` and `TestSettingsLink`: the `mostra_*` columns written by hand, without `collectionColumns()`.
  - `TestFaq`: a title that is not nullable, so every save needs it.
  - `TestSection`: one area model for two owners, with `CHK_owner` and three partial unique indexes.
  - `TestStep`: `blockColumns()`, and an area that takes its own type.
  - `TestTip` and `TestCallout`: `mostra_rank` written by hand. `TestTip` has a host's own `block_type`.
- `integration-tests/modules/test-content/cms-config.ts` - `buildTestConfig()`, the config over the models. It
  has `storeRelationsLimit: 4`, a rule over two sections of the settings, and labels from `t()`. Its routes are a
  function of the default routes, which puts the links on the route of the settings.
- `src/lib/__tests__/fixtures.ts` - re-exports `buildTestConfig` and the models. 74 unit test files import it.
- 288 reads of `collections[n]` or `blocks[n]`, 215 of them in
  `src/lib/registry/definition/__tests__/prepare-registry.unit.spec.ts`, and 47 reads of `sections[n]`. They
  depend on the order of the config.
- 134 files outside `migrations/` name a test model or its slug: 87 in `src/`, 14 in `integration-tests/http/`,
  19 in `integration-tests/admin/`, and 11 in `integration-tests/modules/`. "recipe" appears about 2,100 times.
- `integration-tests/admin/app/build-admin-config.ts` - changes the recipe, the FAQ, the settings and the tag by
  slug, through four builders in `app/utils/`.
- `integration-tests/plugins/test-host/.medusa/server/src/api/middlewares.ts` - the relation paths of the store
  tests, such as `related_recipe.notes` and `tags.recipes.title`. Git tracks the built file alone.
- `src/lib/registry/routes/prepare-routes.ts` - a route's children are buttons of its table when the route shows
  one list alone.
- `src/` outside the tests - JSDoc examples name test models: `src/lib/model/format-entity-name.ts`
  (`TestRecipe`), `src/lib/service/utils/list-read-method-names.ts` (`listTestRecipes`),
  `src/lib/model/admin-shared/types/model-description.ts` (`recipe_id`). Two workflow files use `vegan` in
  an example filter.
- `docs/` and `README.md` name no test model. `CONTRIBUTING.md` names the `Test*` models only as a kind.
- `integration-tests/modules/test-content/migrations/` - 14 migrations and `.snapshot-test-content.json`.
  Lessons: [a-migration-snapshot-is-named-after-the-module-key](../../../lessons/a-migration-snapshot-is-named-after-the-module-key.md),
  [prettier-on-integration-tests-rewrites-the-test-migrations](../../../lessons/prettier-on-integration-tests-rewrites-the-test-migrations.md).
- The first host, `apps/backend/src/cms/` - collections `page`, `post`, `post_author`, `post_category`,
  `post_tag`, `site_settings`, `product_page` and `product_settings`, and blocks such as `hero`, `text`,
  `image_text`, `card_grid` with `card`, and `accordion_item`. The authors and the tags are child routes of the
  blog, and the product settings one of the product pages. A product page picks its product through
  `mostra:products`, and lays out its fields in tabs, rows and a group. The product settings edit their text in
  a drawer and their FAQ on a page, with at least one item.

## Target Behavior

- The test models and their config use the names of a store's content. No test, test model, builder or JSDoc
  example names a recipe, a step, a tip, a callout, an FAQ or a settings link.
- Each case of "Current State and Evidence" exists on a renamed model.
- The models of "Added models" are in the config, and the test app starts with it.
- Every test checks what it checks today. The count of tests in each layer stays the same.
- The test module has one migration, which creates every table.

## Proposed Solution

- **T1. Shapes and names from a host's content (user, 2026-12-21).** The models take the names and the shapes of
  the first host's content. They take only the fields a case needs, as the tests stand apart from any host.
  - Rejected: a copy of the host's collections. They carry the fields of one store's business, and the
    repository goes public.
  - Rejected: keeping recipes. Each new case would need a column no host has.
- **T2. Today's models are renamed, not split.** One renamed model replaces each old one. A test changes its
  names, labels, values, addresses and id prefixes, and nothing else.
  - Rejected: splitting the recipe into a page with areas and a post with fields, as the host has them. Each
    use of the recipe would need a choice, and a test that checks fields and areas together would change.
- **T3. The models the coverage needs are added now (user, 2026-12-21).** They are listed in "Added models".
  `sub-test-coverage` names each case they serve, so the test content is built once, with one migration.
  They get no tests here.
  - New collections and blocks come after today's in the config, and new sections after a collection's own. So
    `collections[0]` is the post, as it was the recipe.
  - A test that lists every collection, route or block gets the new members. What it checks about each stays.
  - An added field or rule never changes the check of a renamed test. When one would, the field goes to an
    added model instead.
  - Rejected: adding them in `sub-test-coverage`. Its scenarios would wait for new columns and new
    migrations, as C4 shows.
- **T4. A field that needs a host's Admin code is plain here (user, 2026-12-21).** `author_id` is a relationship
  without an options hook. The Admin folder of the test app's extensions comes with P5.1 of
  `sub-test-coverage`, and that sub-spec adds the hook.
- **T5. The routes follow the host's, and stay a function of the default routes.** The function moves the
  authors and the tags under the post's route, the product settings under the product page's, and the links
  onto the route of the site settings. A route keeps its collection's slug, so a document's address changes with
  its collection's slug alone.
- **T6. The old and the new models live side by side until every layer has moved.** First, the old builder
  becomes `buildRecipeTestConfig`, so the new one takes the name `buildTestConfig`. Then the unit, the HTTP and
  the browser tests move one layer at a time, and the old models go last. Each step leaves the gate passing.
  - Rejected: one change of 134 files. No step inside it would pass the typecheck.
- **T7. One migration at the end (user, 2026-12-21).** In P1.2 the user generates a migration that adds the new
  tables. In P4.2 the user deletes every migration and the snapshot, and generates one migration from nothing.
  Each run starts on a new database, so the migrations of the test module have no history to keep.
- **T8. Every layer moves (user, 2026-12-21).** The unit tests in `src/`, the HTTP tests, the browser tests, the
  test app's builders, the `test-host` middleware and the JSDoc examples in `src/`.

### Renamed models

| Today | New model and slug | Table | Id prefix | Kind |
|---|---|---|---|---|
| `TestRecipe`, `recipe` | `TestPost`, `post` | `test_post` | `tpost` | a list with drafts and an area, edited on its page |
| `TestTag`, `tag` | `TestPostTag`, `post_tag` | `test_post_tag` | `tptag` | a list without drafts, edited on its page |
| `TestSettings`, `settings` | `TestSiteSettings`, `site_settings` | `test_site_settings` | `tsset` | a singleton edited in drawers |
| `TestFaq`, `faq` | `TestFooter`, `footer` | `test_footer` | `tfoot` | a singleton with an area, edited on its page |
| `TestSettingsLink`, `settings_link` | `TestMenuLink`, `menu_link` | `test_menu_link` | `tmlink` | a list without drafts, edited in a drawer |
| `TestStep`, `step` | `TestCardGrid`, `card_grid` | `test_card_grid` | `tcgrid` | a block with an area |
| `TestCallout`, `callout` | `TestImageText`, `image_text` | `test_image_text` | `timgtx` | a block with rich text and a file |
| `TestTip`, `tip` | `TestCard`, `card` | `test_card` | `tcard` | a block of one text |
| `TestSection` | `TestArea` | `test_area` | `tarea` | the area model of every owner |

`footer` and `menu_link` are the models the first host lacks. The footer keeps the singleton edited whole on
its page. The links keep the route of two collections: the site settings with their links beside them.

The post keeps every field of the recipe:

| Recipe | Post | What the field keeps |
|---|---|---|
| `title` | `title` | searchable, a check only the server runs, a rule of publishing |
| `slug` | `slug` | follows `title`, unique among live rows |
| `servings` | `reading_time` | a number, labelled by `t("post.readingTime")` in `cms-test` |
| `vegan` | `featured` | a filterable boolean, `false` by default |
| `cooked_at` | `published_on` | a filterable date, labelled from Medusa's namespace |
| `difficulty` | `layout` | a select over the enum `standard` and `wide`, a not-nullable column, `standard` by default |
| `status` | `status` | a host's own field beside `mostra_status`, **Editorial status**, values `reviewed` and `draft` |
| `labels` | `keywords` | a filterable `text_list` |
| `cover` | `cover` | a media field of one file |
| `gallery` | `gallery` | a media field of three PNG or PDF files |
| `notes` | `notes` | a not-nullable textarea, hidden from the store |
| `summary` | `body` | rich text |
| `related_recipe_id` | `related_post_id` | a relation of the post to itself |
| `tag_ids` | `tag_ids` | a `manyToMany` to `post_tag` |
| `extra`, `metadata` | `extra`, `metadata` | columns the config lists no field for |
| area `sections` | area `sections` | takes `card_grid` and `image_text` |

The other renamed models:

- **`post_tag`:** `name`, `slug` and `description`, in the sections of the tag today. The relation back is
  `posts`.
- **`site_settings`:** `title`, **Our shop** by default, `announcement` in place of `featured_note`, and
  `featured_post_id` in place of `featured_recipe_id`. The rule over both sections refuses the title
  **Featured** without an announcement, with "Write the announcement first".
- **`footer`:** a not-nullable `title`, and the area `columns` in place of `questions`, which takes `card`.
- **`menu_link`:** `label`, **Learn more** by default, and `url`, sorted by `label`.
- **`card_grid`:** `title` in place of `heading`, and the area `items` in place of `tips`, which takes `card` and
  `card_grid`.
- **`image_text`:** `body` and `image`, as the callout has them.
- **`card`:** `title` in place of `text`, and the host's own `block_type`.

Labels and option values follow the names: **Post**, **Tag**, **Site settings**, **Footer**, **Link**,
**Card grid**, **Image with text** and **Card**. The Admin builders keep their layouts under new names. The
recipe's **Kitchen** tab becomes **Editorial**, and the borrowed comboboxes become **Topic** and **Audience**.
They still borrow `cover` and `keywords`. P3.2 of `sub-test-coverage` moves them to the post's own columns
`topic` and `audiences`, which "Added models" adds.

### Added models

Each one serves cases that `sub-test-coverage` names.

| Model and slug | Kind | Its fields and areas | Cases it serves |
|---|---|---|---|
| `TestPage`, `page` | a list with drafts and an area, edited on its page | `title`, required at every save. `slug`, from `title`, required to publish, unique among live rows, in a side section. An **SEO** tab, a validation scope of its own, with `seo_title`, which takes its placeholder from `title`, a required `seo_description`, and a collapsible **Sharing** with `og_image`. The area `sections` takes `hero`, `text`, `card_grid` and `image_text` | tabs with a validation scope, a collapsible, a page found from **Content** |
| `TestProductPage`, `product_page` | a list with drafts and an area, a child route's parent | `product_id`, a required combobox over `mostra:products`, its title. A **Specification** tab with `origin`, a row of `weight` and `finish`, `materials` as a `text_list`, and a group **Ratings** with a row of `durability` and `comfort`, each from 1 to 5. The area `sections` takes `hero` and `text`, at most four | a product picked and saved, a row, a group, the checks of a number, the most blocks of an area |
| `TestProductSettings`, `product_settings` | a singleton with its text in a drawer and its area on a page | `shipping_returns`, required rich text. The area `faq` takes `accordion_item`, at least one | the least number of blocks, the two edit modes of one singleton |
| `TestPostAuthor`, `post_author` | a list without drafts, edited in a drawer, a child route | `name`, required, `role` with a description, and `bio` | a child route of a list, a relationship to another collection |

The post gets a side section **Details**, after its own sections, with `author_id`, a relationship to
`post_author`, `excerpt`, a textarea of at most 200 characters with a recommended length of 160, and
`product_ids`, a combobox of up to four products over `mostra:products`. The post also gets the columns `topic`,
a text, and `audiences`, an array, with no field in the shared config.

| Block | Its fields |
|---|---|
| `hero` | `title`, required to publish, `subtitle`, `image`, an image file, `cta_label`, and `cta_href`, a URL |
| `text` | `title` and `body`, rich text |
| `accordion_item` | `title`, required to publish, and `body`, rich text |

The area model `TestArea` belongs to one owner, so `CHK_owner` is
`num_nonnulls(post_id, footer_id, page_id, product_page_id, product_settings_id) = 1`, with a partial unique
index for each owner.

### Alternatives Considered

- **Running the tests on the first host:** B2 rejects it. The plugin imports nothing from a project, and a test
  would change the host's content.
- **Keeping recipes and adding host-shaped models for new tests alone:** two domains in one test app, and the
  recipe's borrowed fields stay.

## Data Model and Persistence

The tables of the test module change. No table of the plugin and nothing a host sees changes. The test app
holds both sets of tables from P1.2 to P4.2. The test database starts empty on every run, so no data moves.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A rewritten test checks less than before | The count of tests per layer is the same, and each moved file is seen to fail once with a value changed by hand | the counts recorded in P1.1, compared at each exit gate |
| A new collection changes the order of the config | New collections, blocks and sections come last, so the indices keep their meaning | P1.3, `prepare-registry.unit.spec.ts` passes with its indices unchanged |
| An added field breaks a renamed test | The field goes to an added model, by T3 | the layer's tests pass in their step |
| An added model's config is invalid | The test app does not start, as the CMS checks its config at start | P1.3 builds the registry, and P2.1 starts the app |
| The child routes change a list's page in the Admin | The post's and the product page's tables show their child pages as buttons. A scenario that counts the buttons of a table gets them | P3.2, the whole `yarn test:admin` |
| The generator finds no snapshot and recreates the tables | In P4.2 the snapshot goes with the migrations on purpose, so one migration creates every table | the HTTP tests pass on a new database |
| Prettier rewrites the migrations | Files are formatted by path, never by folder | `git status --short` shows no migration the user did not generate |
| The built `test-host` file falls out of step | It is edited by hand in the same step as the HTTP tests | the store tests that select relations pass |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| A check changes by accident during the rename | high | tests | T2, the counts of tests, and a review of each phase's diff for changed values | a changed expected value that still passes |
| A step breaks tests of another layer | medium | tests | T6: each layer moves alone, and the other layers keep the old config until their phase | none |
| An added model has a mistake no test sees | medium | tests | the start of the test app checks its config, and `sub-test-coverage` tests each model on every layer | a mistake in a shape that only a scenario reaches, until that scenario exists |
| Other branches add tests on recipes meanwhile | medium | tests | the phases merge one after another, and each rebase moves the new tests too | a merge conflict |

**Rollout:** one pull request, with a commit for each phase (user, 2026-12-21). No changeset, as a host sees no
change.

**Rollback:** a phase's commit is reverted on its own. Before P4.2 the old models still serve every layer that
has not moved.

## Dependencies

- The test database, `yarn test:db:up`, and the user's `yarn test:db:generate` in P1.2 and P4.2.
- [sub-test-coverage](../2026-12-17-sub-test-coverage.md) waits for this sub-spec. It is rewritten
  before its Phase 1: it covers the unit, HTTP and browser layers (user, 2026-12-21), uses the models of this
  sub-spec, and drops its C4.

## Out of Scope

- Tests of the added models, new scenarios and new cases. They belong to `sub-test-coverage`.
- The options hooks and the field components of a host, in the test app's Admin. They come with P5 of
  `sub-test-coverage`.
- The host's shapes no case of either sub-spec needs, such as `post_category`, `latest_posts`,
  `featured_products` and `category_tiles`.
- Production code, apart from JSDoc examples.

## Acceptance Criteria

- [x] A search of `packages/cms/` outside `migrations/` finds no `recipe`, `TestTag`, `TestSettings`, `TestFaq`,
      `TestSection`, `TestStep`, `TestTip`, `TestCallout` or `settings_link`, and no `faq` that names the old
      model. The product settings' area `faq`, which "Added models" names, stays.
- [x] Each case listed in "Current State and Evidence" exists on a renamed model.
- [x] Each model of "Added models" is in the config, and the test app starts with it.
- [x] `yarn test:unit`, the HTTP tests and `yarn test:admin` pass with the counts of tests recorded in P1.1.
- [x] The test module has one migration and its snapshot.
- [x] The gate passes.

## Phasing

### Phase 1 - Unit tests on the new models

**Goal:** the new models and their config exist, and every unit test runs on them.

**Prerequisites:** none.

**Exit gate:** `yarn test:unit` passes with the count of P1.1. The HTTP tests pass on the old config. The gate
passes.

### Phase 2 - HTTP tests on the new models

**Goal:** the test app and every HTTP test run on the new config.

**Prerequisites:** Phase 1.

**Exit gate:** the HTTP tests pass with the count of P1.1. The gate passes.

### Phase 3 - Browser tests on the new models

**Goal:** the Admin's test app and every scenario run on the new config.

**Prerequisites:** Phase 2.

**Exit gate:** `yarn test:admin` passes twice in a row, with the count of P1.1. The gate passes.

### Phase 4 - The old models go

**Goal:** nothing names the old models, and the test module has one migration.

**Prerequisites:** Phase 3.

**Exit gate:** the gate, the HTTP tests and `yarn test:admin` pass on a new database. The search of the
acceptance criteria finds nothing.

## Implementation Plan

The gate is `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check` and `yarn test:unit`. A
step formats the files it changed by path.

### Phase 1

1. **P1.1 - The old builder gives up its name**
   - **Outcome:** `buildRecipeTestConfig` is the old config, and the counts of tests are recorded.
   - **Areas:** `integration-tests/modules/test-content/`, `src/lib/__tests__/fixtures.ts`, `medusa-config.ts`,
     `integration-tests/admin/app/build-admin-config.ts`, every file that imports `buildTestConfig`.
   - **Changes:** `git mv cms-config.ts recipe-cms-config.ts`, the function renamed, and every import changed.
     Nothing else changes.
   - **Verification:** the gate passes. The counts of `yarn test:unit`, of the HTTP tests and of
     `yarn test:admin --list` are written in this step's `Verified` line.
   - **Verified:** the typecheck passes. Before the step, `yarn test:unit` ran 2,020 tests in 253 files, and
     `yarn test:admin --list` listed 54 tests in 19 files, the sign-in among them (agent, 2026-12-21). The HTTP
     tests are counted at their first run, before Phase 2.

2. **P1.2 - The new models and their config**
   - **Outcome:** the models of "Renamed models" and "Added models", and `buildTestConfig` over them, beside the
     old ones.
   - **Areas:** `integration-tests/modules/test-content/models/`, `service.ts`, a new `cms-config.ts`,
     `src/lib/__tests__/fixtures.ts`.
   - **Changes:** one file for each new model, the service listing both sets, and the fixtures exporting both
     builders. The routes by T5. The user runs `yarn test:db:generate`.
   - **Verification:** the gate and the HTTP tests pass. The new migration creates the tables of the new models
     and the pivot table of `tag_ids`, and changes no old one.
   - **Verified:** `Migration20261221132523` creates the 16 new tables and `test_post_test_post_tags`, and alters
     no old table (user's `yarn test:db:generate`). On the old config, the HTTP tests run 323 tests in 15 files,
     all passing, and the module integration tests 5 (agent, 2026-12-21).

3. **P1.3 - The unit tests of `src/lib/`**
   - **Outcome:** they run on `buildTestConfig` and the new models.
   - **Areas:** `src/lib/**/__tests__/`.
   - **Changes:** names, labels, values and id prefixes, by the tables of "Renamed models". A test that lists
     every collection, route or block gets the added ones, by T3.
   - **Verification:** `yarn test:unit src/lib` passes with the same count as before the step.
     `prepare-registry.unit.spec.ts` builds the registry from the new config.
   - **Verified:** every file of `src/lib/` passes with its count before the step. The shared helper
     `src/lib/__tests__/utils/build-changed-config.ts` builds the new config too (agent, 2026-12-21).

4. **P1.4 - The unit tests of `src/workflows/`, `src/modules/` and `src/admin/`**
   - **Outcome:** no unit test imports `buildRecipeTestConfig` or an old model.
   - **Areas:** `src/workflows/**/__tests__/`, `src/modules/**/__tests__/`, `src/admin/**/__tests__/`.
   - **Changes:** as in P1.3. The module integration test `src/modules/cms/__tests__/create-cms-version.integration.spec.ts`
     moves too, as it reads the CMS's table alone.
   - **Verification:** the exit gate of the phase.
   - **Verified:** `yarn test:unit` runs 2,020 tests in 253 files, all passing. `yarn lint`, `yarn typecheck`,
     `yarn typecheck:admin` and `yarn format:check` pass (agent, 2026-12-21).

### Phase 2

1. **P2.1 - The test app and the HTTP tests**
   - **Outcome:** `medusa-config.ts` gives the HTTP tests `buildTestConfig`, and they run on it.
   - **Areas:** `medusa-config.ts`, `integration-tests/http/`, `integration-tests/plugins/test-host/`.
   - **Changes:** the HTTP tests as in P1.3. The `test-host` paths become `posts.title`, `related_post.title`,
     `related_post.notes`, `related_post` and `tags.posts.title`. `buildAdminConfig` keeps the old builder.
   - **Verification:** the exit gate of the phase. The app starts with the added models in its config.
   - **Verified:** the HTTP tests run 323 tests in 15 files, all passing. Each moved file failed once with an
     expected value changed by hand. The list of routes gets the added ones, and the post's actions get the
     buttons of its child routes. The store test of a relation that is no relation asks for `articles`, as
     `posts` is now the tag's relation. The gate passes (agent, 2026-12-21).

### Phase 3

1. **P3.1 - The builders of the Admin's test app**
   - **Outcome:** `buildAdminConfig` builds on `buildTestConfig`.
   - **Areas:** `integration-tests/admin/app/`.
   - **Changes:** `git mv` of the four builders to `build-post-with-tabs.ts`, `build-footer-with-sections.ts`,
     `build-site-settings-with-edits.ts` and `build-post-tag-with-group.ts`, each with its new names.
     `git status --short` shows them as renames.
   - **Verification:** the gate passes. The scenarios run in P3.2, as they change with the builders.
   - **Verified:** three builders changed too much for git to see the move, so the move has a commit of its
     own before the edit (agent, 2026-12-21).

2. **P3.2 - The scenarios**
   - **Outcome:** every scenario runs on the new names.
   - **Areas:** `integration-tests/admin/scenarios/`, `integration-tests/admin/utils/`, the README's examples.
   - **Changes:** names, labels, addresses and values. Scenario files keep their names, as they name their
     subject.
   - **Verification:** the exit gate of the phase.
   - **Verified:** `yarn test:admin` passes twice in a row with 54 tests in 19 files. Each moved scenario file
     failed once with an address changed by hand. A block's field and its document's field are both
     **Title** now, so a scenario finds a block's field by its form path, such as `document.sections.0.title`
     (agent, 2026-12-21).

### Phase 4

1. **P4.1 - The old models and builder go**
   - **Outcome:** only the new models are left.
   - **Areas:** `integration-tests/modules/test-content/`, `src/lib/__tests__/fixtures.ts`, the JSDoc examples
     in `src/`.
   - **Changes:** the old models, `recipe-cms-config.ts` and their exports deleted. The JSDoc examples name
     `TestPost`, `listTestPosts`, `post_id` and `featured`, in the files of "Current State and Evidence" and in
     `src/lib/config/admin-shared/types/table.ts`, `field.ts`, `src/workflows/cms/steps/clear-cms-cache.ts`,
     `src/lib/collection/store/utils/build-relation-filter.ts`, `src/lib/service/types/query-context.ts` and
     `src/lib/document/rows/list-revived-rows.ts`.
   - **Verification:** the gate passes.
   - **Verified:** the gate passes, and `yarn test:unit` runs 2,020 tests in 253 files. Outside `migrations/`,
     the search of the acceptance criteria finds `faq` alone: the product settings' area, which "Added models"
     names, the configs of unit tests that build no test model, URL anchors and `docs/` (agent, 2026-12-21).

2. **P4.2 - One migration**
   - **Outcome:** the test module has one migration and its snapshot.
   - **Areas:** `integration-tests/modules/test-content/migrations/`.
   - **Changes:** the user deletes the migrations and `.snapshot-test-content.json`, and runs
     `yarn test:db:generate`.
   - **Verification:** the exit gate of the phase.
   - **Verified:** `Migration20261221163439` creates the 16 tables of the models and `test_post_test_post_tags`,
     and names no old table (user's `yarn test:db:generate`). On it, the HTTP tests run 323 tests in 15 files
     and `yarn test:admin` 54 tests, all passing. The gate passes (agent, 2026-12-21).

## Short Tracker

- `done` - Phases 1 to 4

## Short Changelog

- 2026-12-21 - Written: the test models renamed after a host's content, and the models the coverage needs added.
- 2026-12-21 - Done: every layer runs on the new models, and the test module has one migration.
