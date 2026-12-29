---
"@mostrajs/admin-ui": patch
"@mostrajs/cms": patch
---

A media field in the Admin says which file could not be uploaded and why, and its library shows a failed search as an error.

**Fixes**
- When the server refuses a file, the field shows the file's name and the server's reason, such as `Could not upload "menu.pdf". The file type "application/pdf" is not allowed.` Before, it showed "Could not upload the file. Try again." for every error.
- The library has no checkbox in the header of its table. Before, a click on it ticked a file that the editor had not picked.
- A search in the library that fails shows "Could not load the files". Before, it showed "No matching files".
- A media field of `@mostrajs/admin-ui` with no `accept`, or with an empty one, takes any type of file. Before, it refused every file.
