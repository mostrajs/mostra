---
"@mostrajs/cms": minor
---

The forms of the CMS come from a package of their own, `@mostrajs/admin-ui`, which npm installs with the plugin.

**Breaking: The type of `required` in a field component**

> Affects a field component that assigns `required` of `fieldConfigs` to a variable or a prop of the type `FieldRequired`.

`required` has the type `"always" | "publish"`, which was the enum `FieldRequired`. The values are the same, and a comparison with `FieldRequired.ALWAYS` or `FieldRequired.PUBLISH` still compiles. Where you name the type, write the texts of the enum:

```ts
import { FieldRequired } from "@mostrajs/cms/admin-extensions"

// before
const required: FieldRequired | undefined = fieldConfigs.title.required

// after
const required: `${FieldRequired}` | undefined = fieldConfigs.title.required
```

**Other changes**
- The screens of the CMS look and work as before. The texts that your project changes under `manager-form-fields` still apply.
