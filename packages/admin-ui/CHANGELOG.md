# @mostrajs/admin-ui

## 0.1.1

### Patch Changes

- [#130](https://github.com/mostrajs/mostra/pull/130) [`a81ab68`](https://github.com/mostrajs/mostra/commit/a81ab6825eca582cc9d3eb4319cd6ab1ef751744) Thanks [@kriss145](https://github.com/kriss145)! - The code of the form fields, the layouts and the media fields is split into smaller parts, with no change to the exports, the texts or how a form works.

- [#119](https://github.com/mostrajs/mostra/pull/119) [`ac66cc8`](https://github.com/mostrajs/mostra/commit/ac66cc8d4f9d5cfb2b594476ec680f797ae13770) Thanks [@kriss145](https://github.com/kriss145)! - The README of `@mostrajs/admin-ui` shows a complete form, how to add a media field to it, and what a pnpm project installs.

  **Other changes**
  - The README has a form that works as it is written, the setup of a media field, and the packages a pnpm project adds.
  - The README says which layouts show a count of errors: a tab and a closed collapsible.

- [#113](https://github.com/mostrajs/mostra/pull/113) [`9082a87`](https://github.com/mostrajs/mostra/commit/9082a8790211f3237b1841e4af7c0d092f898e59) Thanks [@kriss145](https://github.com/kriss145)! - A form in the Admin shows the error of one item of a list, and no longer closes or blocks a save by mistake.

  **Fixes**
  - An error on one item of a list, such as a combobox value that your config no longer lists, shows under the field. Before, the form refused to save and gave no reason. A field component of your own gets the message in `errors` too.
  - An error on a block's field named `message` no longer crashes the form and loses the unsaved changes.
  - A text that starts with `pending:` can be saved. Before, the form took the text for a file and showed "Could not upload the file".
  - A file with a `%` in its URL that is not valid encoding, such as `100%.png`, no longer crashes the form.

- [#121](https://github.com/mostrajs/mostra/pull/121) [`065d54a`](https://github.com/mostrajs/mostra/commit/065d54ac921f99849b1796d0e122e0238a7eeea1) Thanks [@kriss145](https://github.com/kriss145)! - Media fields, lists of texts and blocks in the Admin's forms are clearer and lose no values.

  **Fixes**
  - When a file fails to upload, the media field with the error gets the focus. A screen reader reads the field's label, its description and its error.
  - A chosen file keeps its name and its preview until the whole save has uploaded its files. Before, a field drawn again during the save showed a temporary value.
  - Choosing a file works in an Admin opened over HTTP by an IP address. Before, it threw an error.
  - A media field shows `any image` for `image/*` and short names for office files, such as `DOCX`. The message for a file that is too large says `up to` the limit, as a file of exactly that size is accepted.
  - The media library has a description for a screen reader.
  - In a list of texts, removing one of two equal texts keeps the other one. A long text stays inside the field, and each remove button has a name.
  - Removing or moving a block no longer opens another block that has no error.

- [#116](https://github.com/mostrajs/mostra/pull/116) [`25b4bf5`](https://github.com/mostrajs/mostra/commit/25b4bf5cc0317f51882b876b5b285299c4731774) Thanks [@kriss145](https://github.com/kriss145)! - A field in the Admin's form stays usable after a failed search, and shows a value or an error that it hid before.

  **Fixes**
  - A combobox keeps working when a search or the next page of its options fails, with the message "Could not load the options" under it. Before, one failed request disabled the field until the form was opened again. The field is still disabled when none of its options can be loaded.
  - A select shows a stored value that your config no longer lists as "Unknown value: x". Before, the select looked empty.
  - The fields of a `row` are side by side in an Admin with the package installed from npm. Before, they were one under another.
  - A text in a list of texts can no longer be removed while a save, a publish or a discard runs.
  - When the field component of a node with several fields is missing or fails, each field shows its error. Before, the form refused to save and gave no reason.

- [#118](https://github.com/mostrajs/mostra/pull/118) [`e80520a`](https://github.com/mostrajs/mostra/commit/e80520a1a6926b546345f655fe8121694fad478c) Thanks [@kriss145](https://github.com/kriss145)! - A media field in the Admin says which file could not be uploaded and why, and its library shows a failed search as an error.

  **Fixes**
  - When the server refuses a file, the field shows the file's name and the server's reason, such as `Could not upload "menu.pdf". The file type "application/pdf" is not allowed.` Before, it showed "Could not upload the file. Try again." for every error.
  - The library has no checkbox in the header of its table. Before, a click on it ticked a file that the editor had not picked.
  - A search in the library that fails shows "Could not load the files". Before, it showed "No matching files".
  - A media field of `@mostrajs/admin-ui` with no `accept`, or with an empty one, takes any type of file. Before, it refused every file.

- [#132](https://github.com/mostrajs/mostra/pull/132) [`7211f9b`](https://github.com/mostrajs/mostra/commit/7211f9b22b4656d2c9a150b41e8c463088927747) Thanks [@kriss145](https://github.com/kriss145)! - A media field for several files takes all the files that an editor drops or chooses at once, and its library uses only a file that the editor sees.

  **Fixes**
  - A media field with `multiple: true` adds every file dropped on it, and its file dialog lets an editor choose several. Before, it added the first one and gave no message. When the files are more than the field takes, it adds the first ones and shows how many it holds.
  - A new search in the media library clears the ticked file. Before, **Use file** took a file that the search had hidden.
  - **Add block** is disabled in an area that allows no block types. Before, it opened an empty menu.

  **Features**
  - `MediaDropzone`, `MediaAddControls` and `MediaFileInput` of `@mostrajs/admin-ui` take `onFiles`, which gets all the chosen files, in place of `onFile`.

## 0.1.0

### Minor Changes

- [#105](https://github.com/mostrajs/mostra/pull/105) [`afa23be`](https://github.com/mostrajs/mostra/commit/afa23bee4d6fc1ba9c8a248f8b82380f38f0f644) Thanks [@kriss145](https://github.com/kriss145)! - `@mostrajs/admin-ui` has the form fields, form layouts and media inputs that the Mostra plugins use in the Medusa v2 Admin, as a library of React components.

  **Summary**
  The form fields, form layouts and media inputs of the Mostra plugins are a library of React components for the Medusa v2 Admin. You get it with `@mostrajs/cms`, or install it to build a form of your own.

  **Features**
  - `ManagerFormField` draws a field from its config: text, number, select, combobox, date, media and others.
  - Form layouts have rows, groups, collapsibles and tabs, each with a count of its errors.
  - A field for blocks lets an editor add, order and open them.
  - Media inputs upload a file or pick one from a library, over a source that you give.
  - `FieldInputsProvider` adds inputs of your own beside the built-in ones.
  - `@mostrajs/admin-ui/i18n` has the texts in English and Polish.
  - `@mostrajs/admin-ui/shared` has the helpers without React, for an Admin and a server.

  **Details**
  - `@mostrajs/cms` installs the package with it. Install it yourself only to build a form of your own: `npm install @mostrajs/admin-ui`.
  - The package is not a Medusa plugin, so there is nothing to register in `medusa-config.ts`. The [README](https://github.com/mostrajs/mostra/tree/develop/packages/admin-ui#readme) shows how to register the texts and add an input.
