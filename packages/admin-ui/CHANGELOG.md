# @mostrajs/admin-ui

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
