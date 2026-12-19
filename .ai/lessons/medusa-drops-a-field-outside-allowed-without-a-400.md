---
{"title": "Medusa drops a field outside allowed without a 400", "modules": [], "areas": ["backend"], "topics": ["api-routes", "validation"]}
---

# Medusa drops a field outside allowed without a 400

`validateAndTransformQuery` checks `fields` against the route's `allowed` and the paths a middleware adds
to `req.allowed`. A path outside them is deleted from the selection without an error
(`@medusajs/framework` 2.22.7, `http/utils/get-query-config.js`, `prepareListQuery`). So
`?fields=title,tags.name` answers 200 whether `tags.name` is allowed or not, and a test that reads only
`tags.name` cannot tell the two apart when the answer would hold no tag either way.

A bare `*` is such a path. `FieldParser` reads `*` as a star field, a relation, with an empty name, and no
`allowed` holds an empty name, so it is dropped too. `?fields=*,tags.name` then reads `id` and
`tags.name` only, not every default field plus `tags.name`
(`http/utils/field-filtering/field-parser.js`). A field with no `+`, `-` or `*` in front replaces the
defaults.

Rule: to add a path to the defaults, write `+tags.name`; in a URL a `+` reaches the server as a space,
which `FieldParser` also reads as the `+` modifier. To prove that a middleware's `req.allowed` reached
the route, select a path whose answer differs when it is allowed, such as a related document that only
an allowed path brings.
