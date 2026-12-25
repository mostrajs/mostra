---
{"title": "validateAndTransformBody refuses a key its schema does not name", "modules": ["cms"], "areas": ["backend"], "topics": ["validation", "api-routes", "middleware"]}
---

# validateAndTransformBody refuses a key its schema does not name

`validateAndTransformBody` checks the body with `zodValidator`, which calls `.strict()` on every schema that has the method before it parses (`@medusajs/framework` `dist/zod/zod-helpers.js`, `zodValidator`). So a route's `z.object({...})` behaves as a strict object: a key the schema does not name answers a 400 with `INVALID_DATA`, and is never dropped quietly.

A schema written with `z.object` reads as if Zod strips unknown keys, as it does outside Medusa. A review of the language routes took that reading and reported that an unknown key in the body of a publish would be dropped and the base stream published. The route answers a 400 instead.

Rule: rely on `validateAndTransformBody` to refuse unknown keys, and write no `.strict()` or key check of your own for a body it validates. A schema without the method, such as a union or a schema with a `.transform()`, gets no strict check, so give such a body a strict object at its top.
