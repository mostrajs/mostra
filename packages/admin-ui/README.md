# Mostra Admin UI

`@mostrajs/admin-ui`

The form fields, form layouts and media inputs that the Mostra plugins use in the Medusa v2 Admin. It is a library of React components, not a Medusa plugin, so there is nothing to register in `medusa-config.ts`.

You get it with [`@mostrajs/cms`](https://www.npmjs.com/package/@mostrajs/cms). Install it yourself only to build a form of your own with it. Below 1.0, a minor version can change the exports.

## Features

- One component, `ManagerFormField`, that draws a field from its config: text, number, select, combobox, date, media and others
- Form layouts with rows, groups, collapsibles and tabs, each with a count of its errors
- A field for blocks that an editor adds, orders and opens
- Media inputs with upload and a library, over a source that you give
- Inputs of your own beside the built-in ones, through `FieldInputsProvider`
- Texts in English and Polish

## Compatibility

- Medusa: `^2.22.7`
- Node.js: `>=22.22.0`

## Installation

```bash
npm install @mostrajs/admin-ui
# or
yarn add @mostrajs/admin-ui
```

## Basic setup

Register the texts in your Admin, in `src/admin/i18n/index.ts`. A project with `@mostrajs/cms` has them already.

```typescript
import { formFieldsResources } from "@mostrajs/admin-ui/i18n"
import { MANAGER_FORM_FIELDS_I18N_NS } from "@mostrajs/admin-ui/shared"

export default {
  en: { [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.en },
  pl: { [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.pl },
}
```

A field of a type that has no built-in input, such as rich text, takes its input from a provider around the form:

```tsx
import { FieldInputsProvider } from "@mostrajs/admin-ui"

const INPUTS = { color: ColorInput }

<FieldInputsProvider inputs={INPUTS}>{children}</FieldInputsProvider>
```

`ColorInput` gets the props of the type `ManagerFormInputProps`. Without an input for its type, the field shows a message and keeps its value.

## Exports

- `@mostrajs/admin-ui` - the components, the hooks and their types, for an Admin
- `@mostrajs/admin-ui/shared` - helpers without React, such as `matchesMimeType`, for an Admin and a server
- `@mostrajs/admin-ui/i18n` - `formFieldsResources`, the texts in English and Polish

## License

MIT

## Author

Codee Team - [https://codee.dev](https://codee.dev)
