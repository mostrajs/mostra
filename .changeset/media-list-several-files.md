---
"@mostrajs/admin-ui": patch
"@mostrajs/cms": patch
---

A media field for several files takes all the files that an editor drops or chooses at once, and its library uses only a file that the editor sees.

**Fixes**
- A media field with `multiple: true` adds every file dropped on it, and its file dialog lets an editor choose several. Before, it added the first one and gave no message. When the files are more than the field takes, it adds the first ones and shows how many it holds.
- A new search in the media library clears the ticked file. Before, **Use file** took a file that the search had hidden.
- **Add block** is disabled in an area that allows no block types. Before, it opened an empty menu.

**Features**
- `MediaDropzone`, `MediaAddControls` and `MediaFileInput` of `@mostrajs/admin-ui` take `onFiles`, which gets all the chosen files, in place of `onFile`.
