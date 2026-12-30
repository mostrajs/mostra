---
"@mostrajs/admin-ui": patch
---

Media fields, lists of texts and blocks in the Admin's forms are clearer and lose no values.

**Fixes**
- When a file fails to upload, the media field with the error gets the focus. A screen reader reads the field's label, its description and its error.
- A chosen file keeps its name and its preview until the whole save has uploaded its files. Before, a field drawn again during the save showed a temporary value.
- Choosing a file works in an Admin opened over HTTP by an IP address. Before, it threw an error.
- A media field shows `any image` for `image/*` and short names for office files, such as `DOCX`. The message for a file that is too large says `up to` the limit, as a file of exactly that size is accepted.
- The media library has a description for a screen reader.
- In a list of texts, removing one of two equal texts keeps the other one. A long text stays inside the field, and each remove button has a name.
- Removing or moving a block no longer opens another block that has no error.
