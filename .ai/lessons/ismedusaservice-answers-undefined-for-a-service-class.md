---
{"title": "isMedusaService answers undefined for a service class", "modules": [], "areas": ["backend", "testing"], "topics": ["testing"]}
---

# isMedusaService answers undefined for a service class

`isMedusaService(value)` returns `value?.prototype[MedusaServiceSymbol]`, but the class `MedusaService`
builds sets that symbol in its constructor, `this[MedusaServiceSymbol] = true`, not on its prototype
(`@medusajs/utils` 2.22.7, `modules-sdk/medusa-service.js`). So the check answers `undefined` for
`MedusaService({ Model })` itself, and for any class that extends it, until an instance exists.

Rule: to check in a unit test that a class extends `MedusaService`'s, look for a generated method it
inherits, such as `retrieveTestRecipe` on its prototype, instead of `isMedusaService`.
