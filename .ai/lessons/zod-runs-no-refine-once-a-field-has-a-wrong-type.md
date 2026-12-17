---
{"title": "Zod runs no refine once a field has a wrong type", "modules": ["cms"], "areas": ["backend"], "topics": ["validation"]}
---

# Zod runs no refine once a field has a wrong type

`z.object({ title: z.string(), note: z.string() }).refine(...)` given `note: null` reports the type of
`note` alone. The `refine` does not run, whatever the title is (checked with `zod` 4.6.6, 2026-12-16). An
option outside a `z.enum()` stops it the same way. A limit or a field's own `refine` does not: after
`.max()` or `.refine()` of the field fails, the object's `refine` still runs.

Code that leaves out some of Zod's issues loses the rule with them. A save of one section of a singleton
leaves out the issues of the other sections, so a broken title passed when another section was empty or
stored a removed option.

Neither JSON Schema nor `safeParse` says whether the object's `refine` runs:

- `z.toJSONSchema()` turns a schema with `.meta({ id })` into a `$ref`, and describes `z.coerce.string()`
  and `.catch()` as a plain string, though both take `null`.
- `safeParse(null)` also fails on a field's own `refine`, which does not stop the object's.

Ask Zod: put the field's schema in an object with a `refine` that records that it ran, and parse the value.
`isReadableByRule` does so. Before you leave an issue out, give the rule a value it can read.
