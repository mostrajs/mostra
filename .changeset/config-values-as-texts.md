---
"@mostrajs/cms": minor
---

The config takes plain texts, such as `type: "text"`, beside the members of the enums.

**Highlight: A config without enums**

Write a value as a text, with no enum to import. Your editor suggests the values, and TypeScript refuses a wrong one:

```ts
fields: {
  title: { type: "text", label: "Title" },
  cover: { type: "media", label: "Cover", stores: "id" },
},
admin: { edit: "drawer" },
```

It works for `type` of a field, a layout node and a table's action, and for `edit`, `position`, `validationScope` and `stores`. A media provider takes texts in `stores` too. A config written with `FieldType.TEXT` and the other enums works as before.

**Other changes**
- The config types, such as `FieldConfig`, hold the texts of the enums. If your code reads a value from one into a variable of an enum type, write the type as `` `${FieldType}` ``.
