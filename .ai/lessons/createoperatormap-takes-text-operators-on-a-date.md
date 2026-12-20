---
{"title": "createOperatorMap takes text operators on a date", "modules": ["cms"], "areas": ["backend"], "topics": ["validation", "api-routes"]}
---

# createOperatorMap takes text operators on a date

Medusa's `createOperatorMap(type)` from `@medusajs/medusa/api/utils/validators` takes `$like`, `$ilike`,
`$re` and `$contains` beside the comparisons, whatever `type` is. A date schema passes
`?cooked_at[$like]=2026-10-01`, as the value is a valid date, and the database answers 500. Its object
of operators is not strict either, so an unknown operator such as `$foo` is dropped and the request
answers 200.

Checked on Medusa 2.22.7, through the HTTP tests of the store list.

For a date, build the object of operators yourself: the comparisons `$eq`, `$ne`, `$in`, `$nin`, `$gt`,
`$gte`, `$lt` and `$lte` in a `z.strictObject`, as `build-field-filter.ts` does. Any other operator then
answers 400.
