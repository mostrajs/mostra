---
"@mostrajs/admin-ui": patch
"@mostrajs/cms": patch
---

A field in the Admin's form stays usable after a failed search, and shows a value or an error that it hid before.

**Fixes**
- A combobox keeps working when a search or the next page of its options fails, with the message "Could not load the options" under it. Before, one failed request disabled the field until the form was opened again. The field is still disabled when none of its options can be loaded.
- A select shows a stored value that your config no longer lists as "Unknown value: x". Before, the select looked empty.
- The fields of a `row` are side by side in an Admin with the package installed from npm. Before, they were one under another.
- A text in a list of texts can no longer be removed while a save, a publish or a discard runs.
- When the field component of a node with several fields is missing or fails, each field shows its error. Before, the form refused to save and gave no reason.
