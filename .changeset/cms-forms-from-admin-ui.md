---
"@mostrajs/cms": minor
---

The forms of the CMS come from a package of their own, `@mostrajs/admin-ui`, which npm installs with the plugin.

**Other changes**
- The screens of the CMS look and work as before. The texts that your project changes under `manager-form-fields` still apply.
- `required` in the `fieldConfigs` of a field component has the type `"always" | "publish"`, with the same values as the enum `FieldRequired`. If your code names the type, write it as `` `${FieldRequired}` ``. Comparisons with the enum work as before.
