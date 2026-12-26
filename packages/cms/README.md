# Mostra

`@mostrajs/cms`

Mostra is a CMS for Medusa v2 that keeps your content in your store's own project. You define it as data models, editors manage it in the Admin, and the Store API serves it to your storefront.

Your content shares the store's database, Admin, users, and roles.

You don't host a separate CMS, and you don't copy product data between two systems.

## Features

- Content as Medusa data models in a module of your own, described by one typed config
- Admin screens under **Mostra**: tables with filters and sorting, and forms in sections and tabs
- Editing on a page or in a drawer, and routes that group collections into pages
- Drafts and versions per collection: **Publish**, **Unpublish**, **Discard**, and a version history to restore from
- Singletons for one-of-a-kind content such as site settings
- Blocks in areas, ordered and nested, for page builders and repeated content
- Fields: text, number, boolean, date, select, combobox, text list, slug, URL, rich text, media, and relationships between collections
- Pickers of the store's products and product categories, built into the plugin, with no Admin code of your own
- Rich text through an editor package, such as [`@mostrajs/rich-text-lexical`](https://www.npmjs.com/package/@mostrajs/rich-text-lexical), with the formatting each field allows, and rendered in your storefront with React or as HTML
- Media through Medusa's File Module, or a media provider of your own
- Server-side validation with Zod schemas, mirrored in the Admin, and your own rules at every write
- Admin extensions: your own field components, options loaded by a hook, and widgets in the plugin's pages
- The Admin in English and Polish, with the texts of your config translatable
- Store API for published documents, with field selection, related documents, filters by fields, dates and relations, and lookup by slug
- Workflows exported for your own routes and subscribers

## Compatibility

- Medusa: `^2.22.7`, any 2.x release from 2.22.7
- Node.js: `>=22.22.0`

## Installation

```bash
npm install @mostrajs/cms
# or
yarn add @mostrajs/cms
```

The `richtext` fields need an editor, which is a package of its own. Skip it when your content has no rich text:

```bash
npm install @mostrajs/rich-text-lexical
# or
yarn add @mostrajs/rich-text-lexical
```

The [README of the editor](https://github.com/mostrajs/mostra/tree/develop/packages/rich-text-lexical#readme) shows how to register it.

## Basic setup

The plugin needs two things of yours first: a module that holds your content models, and the CMS config that describes them. [Getting started](./docs/getting-started.md) writes both, step by step.

Then register the module and the plugin in `medusa-config.ts`:

```typescript
import { cmsConfig } from "./src/cms/config"

module.exports = defineConfig({
  // ...
  modules: [{ resolve: "./src/modules/content" }],
  plugins: [
    {
      resolve: "@mostrajs/cms",
      options: { config: cmsConfig },
    },
  ],
})
```

Create the tables of your module and of the plugin:

```bash
npx medusa db:generate content
npx medusa db:migrate
```

Continue with the guides under [Documentation](#documentation).

## Documentation

- [Overview](./docs/index.md)
- [Getting started](./docs/getting-started.md)
- [AI agents](./docs/ai-agents.md)
- [Models](./docs/models.md)
- [Collections](./docs/collections.md)
- [Blocks and areas](./docs/blocks.md)
- [Drafts and versions](./docs/drafts.md)
- [Fields](./docs/fields.md)
- [Text and links](./docs/text-and-links.md)
- [Select and combobox](./docs/options/index.md)
- [Options hooks](./docs/options/hooks.md)
- [Relationships](./docs/relationships.md)
- [Rich text](./docs/rich-text/index.md)
- [Rendering rich text](./docs/rich-text/rendering.md)
- [Media](./docs/media/index.md)
- [Media providers](./docs/media/providers.md)
- [Validation](./docs/validation.md)
- [Pages and tables](./docs/admin.md)
- [Forms](./docs/forms.md)
- [Field components](./docs/field-components.md)
- [Translations](./docs/translations.md)
- [Store API](./docs/store-api.md)
- [Admin API](./docs/admin-api.md)
- [Workflows](./docs/workflows.md)
- [Events and hooks](./docs/events-and-hooks.md)

For the people who edit content in the Admin, the [User guide](./docs/user-guide/index.md) shows how to edit and publish documents, and how to use blocks, the rich text editor, and media.

## Exports

- **`@mostrajs/cms`** - `defineConfig`, `translationKey`, `validateConfig`, `MostraService` for your module's service, the config types, the media providers (`FileMediaProvider`, `AbstractMediaProvider`), the types of a rich text editor, and the document events
- **`@mostrajs/cms/workflows`** - the plugin's workflows and steps, for your own routes and subscribers
- **`@mostrajs/cms/admin-extensions`** - `defineFieldComponent`, `defineOptionsHook`, `defineRichTextEditor`, `useDocumentValue`, and `useBlockPlace`, with their types, for your Admin
- **`@mostrajs/cms/shared`** - code that runs on the server and in a browser, such as `sanitizeUrl`, `escapeHtml`, and `normalizeSlug`

## License

MIT

## Author

Codee Team ([https://codee.dev](https://codee.dev))
