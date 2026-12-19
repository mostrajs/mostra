---
{"title": "applyAndAndOrOperators drops strict from the schema it merges", "modules": [], "areas": ["backend"], "topics": ["validation", "api-routes"]}
---

# applyAndAndOrOperators drops strict from the schema it merges

Medusa's `applyAndAndOrOperators(schema)` (`@medusajs/medusa`, `api/utils/common-validators/common.js`)
returns `schema.merge(z.object({ $and, $or }))`, where `$and` and `$or` are lists of `schema` itself. In
Zod 4, `merge` takes its catchall from the second object, a plain `z.object`. A `z.strictObject` passed in
comes back as a schema that strips an unknown key without an error. Nothing fails, so a store list that
used to answer 400 for `?foo=1` silently ignores it.

The items of `$and` and `$or` are still parsed by the schema passed in:

- A strict schema passed in, then `.strict()` after the merge: an unknown key answers 400 at the top
  level and inside `$and` and `$or`.
- A plain `z.object` passed in, then `.strict()` after the merge: 400 at the top level, and the key is
  dropped inside `$and` and `$or`. Medusa's product list (`StoreGetProductsParams`) is built this way, and
  it drops an unknown key in a relation's object, such as `variants`, too.

Checked on Medusa 2.22.7 with Zod 4.6.6, through `safeParse` on both schemas.

Call `.strict()` after `applyAndAndOrOperators`, never only before it. Choose the schema passed in by
what `$and` and `$or` must do with an unknown key: strict to refuse it, plain to drop it.
