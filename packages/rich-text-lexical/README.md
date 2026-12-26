# Mostra Rich Text for Lexical

`@mostrajs/rich-text-lexical`

The [Lexical](https://lexical.dev) rich text editor for [`@mostrajs/cms`](https://www.npmjs.com/package/@mostrajs/cms), the Mostra CMS for Medusa v2. It draws the `richtext` fields in the Admin, checks their documents on the server, and renders them in your storefront with React or as HTML.

Below 1.0, a minor version can change the config and the exports.

## Features

- Bold, italic, underline, strikethrough, inline code, subscript and superscript
- Headings, bulleted and numbered lists, quotes, links, and horizontal rules
- The features that each field allows, checked on the server at every save
- Markdown shortcuts, a Markdown view, full screen, and a handle that moves paragraphs
- A React component and an HTML function for your storefront, which check every link
- The editor's texts in English and Polish

## Compatibility

- `@mostrajs/cms`: the versions in `peerDependencies`
- Medusa: `^2.22.7`, any 2.x release from 2.22.7
- Node.js: `>=22.22.0`

## Installation

Install it beside the CMS:

```bash
npm install @mostrajs/cms @mostrajs/rich-text-lexical
# or
yarn add @mostrajs/cms @mostrajs/rich-text-lexical
```

## Basic setup

Set the editor in the CMS config:

```typescript
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { lexicalEditor } from "@mostrajs/rich-text-lexical"

export const cmsConfig = defineConfig({
  // ...module, collections
  editor: lexicalEditor(),
})
```

Then add the package to `plugins` in `medusa-config.ts`, so the Admin has the editor:

```typescript
module.exports = defineConfig({
  // ...
  plugins: [
    {
      resolve: "@mostrajs/cms",
      options: { config: cmsConfig },
    },
    "@mostrajs/rich-text-lexical",
  ],
})
```

Continue with the guides under [Documentation](#documentation).

## Documentation

- [Rich text](https://mostrajs.com/docs/cms/rich-text) - the features, the editor's tools, and what the server checks
- [Rendering rich text](https://mostrajs.com/docs/cms/rich-text/rendering) - React, HTML, and the format of a document

## Exports

- **`@mostrajs/rich-text-lexical`** - `lexicalEditor`, the features, such as `HeadingFeature`, and `findFeature`, for your config
- **`@mostrajs/rich-text-lexical/shared`** - `formatHtml`, `parseDocument`, `validateDocument`, and the other helpers, which run on the server and in a browser
- **`@mostrajs/rich-text-lexical/shared/renderers/react`** - `RichText`, which renders a rich text field in React, and its types

## License

MIT

## Author

Codee Team - [https://codee.dev](https://codee.dev)
