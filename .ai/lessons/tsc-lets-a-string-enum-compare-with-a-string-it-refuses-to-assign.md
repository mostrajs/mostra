---
{"title": "tsc lets a string enum compare with a string it refuses to assign", "modules": [], "areas": ["backend", "admin"], "topics": ["typescript"]}
---

# tsc lets a string enum compare with a string it refuses to assign

When a union of strings becomes a string enum, the typecheck finds only part of the code that still writes the strings. TypeScript 5.9.3 refuses a string where a value of the enum is assigned or passed, so `const edit: EditMode = "drawer"` and `{ type: "text" }` in a `FieldConfig` fail with TS2322. It accepts a comparison with no error, so `collection.admin.edit === "drawer"`, `case "media":` in a `switch` on a `FieldKind` and `kind !== "slug"` still compile. A test that reads a value with `toBe("drawer")` or `toMatchObject({ edit: "page" })` compiles too.

Such code keeps working, as the enum's values are the same strings. But it breaks the rule that a string of a closed set is written in its enum alone, and nothing flags it. When the field types, the edit modes and the layout node types became enums, both typechecks passed with dozens of such comparisons left in production code, and only a search found them.

When you turn a union into an enum, fix what the typecheck reports, then search the code and the tests for each string of the set. Search for comparisons (`=== "x"`, `!== "x"`), `case "x":`, keys of a `Record` (`x: ...`), lists (`["x", "y"]`) and assertions (`toBe("x")`).
