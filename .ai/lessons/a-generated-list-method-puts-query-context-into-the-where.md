---
{"title": "A generated list method puts Query's context into the where", "modules": [], "areas": ["backend"], "topics": ["orm", "dml"]}
---

# A generated list method puts Query's context into the where

`query.graph({ entity, fields, context: QueryContext({ ... }) })` hands the context to the module service
as `filters.context` (`@medusajs/query` 2.22.7, `query/module-data-fetcher.js`). The `list` and
`listAndCount` methods `MedusaService` generates do not take it out: `buildQuery` copies every key of the
filters into the MikroORM `where` (`@medusajs/utils`, `modules-sdk/build-query.js`). The read then fails,
and the route answers 500 `unknown_error` with this in the log:

```
Trying to query by not existing property TestRecipe.context
```

Checked through the CMS store route with the test module's service on `MedusaService` (2026-12-19). A read
without a context works, so the failure shows only on the requests that pass one.

Rule: pass a Query context only to an entity whose module service overrides its `list` and
`listAndCount` methods to take `context` out of the filters, as Medusa's Product module does and as
`MostraService` does for every model of a host's module.
