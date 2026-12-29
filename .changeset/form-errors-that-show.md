---
"@mostrajs/admin-ui": patch
"@mostrajs/cms": patch
---

A form in the Admin shows the error of one item of a list, and no longer closes or blocks a save by mistake.

**Fixes**
- An error on one item of a list, such as a combobox value that your config no longer lists, shows under the field. Before, the form refused to save and gave no reason. A field component of your own gets the message in `errors` too.
- An error on a block's field named `message` no longer crashes the form and loses the unsaved changes.
- A text that starts with `pending:` can be saved. Before, the form took the text for a file and showed "Could not upload the file".
- A file with a `%` in its URL that is not valid encoding, such as `100%.png`, no longer crashes the form.
