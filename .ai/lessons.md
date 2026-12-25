# Lessons

This catalog indexes 55 focused lessons. Route the task first, then read only
records whose modules, areas, or topics match the work.

## How to use this catalog

1. Start with the exact module id when the task names one - module ids match the folders in `.ai/specs/`.
2. Add every matching area: `backend`, `admin`, `testing`, `tooling`.
3. Use topics to narrow cross-cutting concerns such as `caching`, `orm`, `metadata`, or `migrations`.
4. Open only the linked records that match; do not bulk-read `.ai/lessons/`.

Add a lesson as one kebab-case record in `.ai/lessons/` plus one row here. Hard safety and
workflow rules belong in `AGENTS.md`; a lesson carries the evidence, the failure mode, and the
durable rule.

## admin

- [A DataTable filter reaches the URL as JSON](lessons/a-datatable-filter-reaches-the-url-as-json.md) - module:cms; area:admin; topic:api-routes
- [A menu that gives focus back scrolls to a moved trigger](lessons/a-menu-that-gives-focus-back-scrolls-to-a-moved-trigger.md) - module:cms; area:admin; topic:ui
- [A route config's translationNs must be a string literal](lessons/a-route-config-translationns-must-be-a-string-literal.md) - module:cms; area:admin; topic:i18n
- [A shared widget zone shares one saved layout](lessons/a-shared-widget-zone-shares-one-saved-layout.md) - module:cms; area:admin; topic:ui
- [An Admin i18n namespace of its own survives the merge](lessons/an-admin-i18n-namespace-of-its-own-survives-the-merge.md) - module:cms; area:admin; topic:i18n
- [A module file the Admin imports cannot import a Node module](lessons/a-module-file-the-admin-imports-cannot-import-node-modules.md) - area:admin,backend; topic:tooling,typescript
- [A unit-tested Admin helper imports the toolkit from shared](lessons/a-unit-tested-admin-helper-imports-the-toolkit-from-shared.md) - module:cms; area:admin,testing; topic:testing,tooling
- [An augmentation of admin-shared needs an import of it](lessons/an-augmentation-of-admin-shared-needs-an-import-of-it.md) - module:cms; area:admin; topic:typescript
- [DataTable rowHref gets the table row, not the data](lessons/datatable-rowhref-gets-the-table-row-not-the-data.md) - area:admin; topic:typescript
- [Lexical's history is off where there is no window](lessons/lexical-history-is-off-where-there-is-no-window.md) - module:cms; area:admin,testing; topic:testing
- [The Admin styles no class only the plugin uses](lessons/the-admin-styles-no-class-only-the-plugin-uses.md) - module:cms; area:admin; topic:ui, tooling
- [useFormContext renders its component on every form state change](lessons/useformcontext-renders-its-component-on-every-form-state-change.md) - module:cms; area:admin; topic:ui

## backend

- [A cascading restore brings back rows deleted earlier](lessons/a-cascading-restore-brings-back-rows-deleted-earlier.md) - area:backend; topic:dml,orm,workflows
- [A generated list method searches with q](lessons/a-generated-list-method-searches-with-q.md) - area:backend; topic:dml,orm
- [A generated list method puts Query's context into the where](lessons/a-generated-list-method-puts-query-context-into-the-where.md) - area:backend; topic:orm,dml
- [A translation read drops the fields Medusa's settings hide](lessons/a-translation-read-drops-the-fields-medusa-settings-hide.md) - module:cms; area:backend; topic:workflows,i18n
- [A unique index violation answers 400, not 422](lessons/a-unique-index-violation-answers-400-not-422.md) - area:backend; topic:orm,validation
- [A cycle of cascades makes every soft delete throw](lessons/a-cycle-of-cascades-makes-every-soft-delete-throw.md) - area:backend; topic:dml,orm
- [applyAndAndOrOperators drops strict from the schema it merges](lessons/applyandandoroperators-drops-strict-from-the-schema-it-merges.md) - area:backend; topic:validation,api-routes
- [createOperatorMap takes text operators on a date](lessons/createoperatormap-takes-text-operators-on-a-date.md) - module:cms; area:backend; topic:validation,api-routes
- [An empty cached query result carries no tags](lessons/an-empty-cached-query-result-carries-no-tags.md) - area:backend; topic:caching
- [A Query filter on a relation narrows the parents, not the relation](lessons/a-query-filter-on-a-relation-narrows-the-parents-not-the-relation.md) - area:backend; topic:orm
- [A module service in a step hides its class statics](lessons/a-module-service-in-a-step-hides-its-class-statics.md) - area:backend; topic:workflows
- [A model key in MedusaService must match its DML name](lessons/a-model-key-in-medusaservice-must-match-its-dml-name.md) - area:backend; topic:dml,orm
- [db:generate misses a changed WHERE of a partial index](lessons/db-generate-misses-a-changed-where-of-a-partial-index.md) - area:backend; topic:dml,migrations
- [A migration snapshot is named after the module key](lessons/a-migration-snapshot-is-named-after-the-module-key.md) - area:backend; topic:dml,migrations
- [Clear a cache key before rewriting it](lessons/clear-a-cache-key-before-rewriting-it.md) - area:backend; topic:caching
- [The File Module's listFiles fails whole on one missing key](lessons/file-module-listfiles-fails-whole-on-one-missing-key.md) - module:cms; area:backend; topic:files,media
- [isMedusaService answers undefined for a service class](lessons/ismedusaservice-answers-undefined-for-a-service-class.md) - area:backend,testing; topic:testing
- [jsonb does not keep the order of keys](lessons/jsonb-does-not-keep-the-order-of-keys.md) - module:cms; area:backend; topic:database,orm
- [Medusa drops a field outside allowed without a 400](lessons/medusa-drops-a-field-outside-allowed-without-a-400.md) - area:backend; topic:api-routes,validation
- [Medusa loads models only from the top of the models folder](lessons/medusa-loads-models-only-from-the-top-of-the-models-folder.md) - area:backend; topic:dml
- [Medusa toHandle keeps letters outside ASCII](lessons/medusa-tohandle-keeps-letters-outside-ascii.md) - area:backend; topic:validation
- [MikroORM writes inserts before updates in one flush](lessons/mikro-orm-writes-inserts-before-updates-in-one-flush.md) - area:backend; topic:orm,database
- [Module events invalidate the cache only after the workflow](lessons/module-events-invalidate-the-cache-only-after-the-workflow.md) - area:backend; topic:caching,workflows
- [Two conditions on one relation in $and match separate rows](lessons/two-conditions-on-one-relation-in-and-match-separate-rows.md) - module:cms; area:backend; topic:orm
- [Zod 4 runs an array's max on a text too](lessons/zod-array-max-also-runs-on-a-text.md) - module:cms; area:backend,admin; topic:validation
- [Zod runs no refine once a field has a wrong type](lessons/zod-runs-no-refine-once-a-field-has-a-wrong-type.md) - module:cms; area:backend; topic:validation
- [tsc lets a string enum compare with a string it refuses to assign](lessons/tsc-lets-a-string-enum-compare-with-a-string-it-refuses-to-assign.md) - area:backend,admin; topic:typescript
- [validateAndTransformBody refuses a key its schema does not name](lessons/validateandtransformbody-refuses-a-key-its-schema-does-not-name.md) - module:cms; area:backend; topic:validation,api-routes,middleware

## tooling

- [Vite reloads the Admin when it finds a new package](lessons/vite-reloads-the-admin-when-it-finds-a-new-package.md) - area:tooling,testing,admin; topic:testing,tooling
- [A host's Vite serves its own stale copy of admin-extensions](lessons/a-host-vite-serves-its-own-stale-copy-of-admin-extensions.md) - module:cms; area:tooling,admin; topic:tooling
- [git loses the rename of a one-line file whose line changes](lessons/git-loses-the-rename-of-a-one-line-file-whose-line-changes.md) - area:tooling,admin; topic:tooling
- [prettier --write during yarn dev can compile an empty file](lessons/prettier-write-during-yarn-dev-can-compile-an-empty-file.md) - area:tooling; topic:tooling
- [Prettier reads a docs snippet that starts with a brace as a block](lessons/prettier-reads-a-docs-snippet-that-starts-with-a-brace-as-a-block.md) - module:cms; area:tooling; topic:tooling
- [prettier on integration-tests rewrites the test module's migrations](lessons/prettier-on-integration-tests-rewrites-the-test-migrations.md) - area:tooling,testing; topic:tooling,migrations
- [A test database container of another Compose project blocks test:db:up](lessons/a-test-db-container-of-another-compose-project-blocks-test-db-up.md) - area:tooling,testing; topic:tooling,testing,database
- [yalc publish pushes the build yarn dev last compiled](lessons/yalc-publish-pushes-the-build-yarn-dev-last-compiled.md) - area:tooling; topic:tooling
- [yarn dev serves the plugin Admin from its source](lessons/yarn-dev-serves-the-plugin-admin-from-its-source.md) - area:tooling,admin; topic:tooling
- [yarn dev can load a second dashboard into the host's Admin](lessons/yarn-dev-can-load-a-second-dashboard-into-the-host-admin.md) - area:tooling,admin; topic:tooling
- [A pushed build in a pnpm host cannot reach the plugin's dependencies](lessons/a-pushed-build-in-a-pnpm-host-cannot-reach-the-plugin-dependencies.md) - area:tooling,admin; topic:tooling
- [yarn dev compiles a changed test into the package](lessons/yarn-dev-compiles-a-changed-test-into-the-package.md) - area:tooling,testing; topic:tooling,testing
- [yarn typecheck skips the integration tests](lessons/yarn-typecheck-skips-the-integration-tests.md) - area:tooling,testing; topic:testing,typescript
- [pnpm in the plugin hides its Medusa CLI](lessons/pnpm-in-the-plugin-hides-its-medusa-cli.md) - area:tooling; topic:tooling
- [npm validates a new trusted publisher only by a publish within two days](lessons/npm-validates-a-new-trusted-publisher-only-by-a-publish.md) - area:tooling; topic:tooling
- [A trusted publisher publishes directly only with npm publish allowed](lessons/a-trusted-publisher-publishes-directly-only-with-npm-publish.md) - area:tooling; topic:tooling
