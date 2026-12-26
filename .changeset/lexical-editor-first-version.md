---
"@mostrajs/rich-text-lexical": minor
---

The Lexical rich text editor for the `richtext` fields of `@mostrajs/cms`: the editor in the Admin, the checks on the server, and the renderers for your storefront.

**Highlight: Rich text with Lexical**

Set the editor in the CMS config:

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { lexicalEditor } from "@mostrajs/rich-text-lexical"

export const cmsConfig = defineConfig({
  // ...module, collections
  editor: lexicalEditor(),
})
```

Then add `"@mostrajs/rich-text-lexical"` to `plugins` in `medusa-config.ts`.

A project that had the editor from `@mostrajs/cms` finds the config and the imports to change in the release notes of `@mostrajs/cms`.

**Features**
- `lexicalEditor({ features })` sets what editors can use and what a save accepts, for every field or for one: text formats, headings, lists, quotes, links and horizontal rules.
- Markdown shortcuts, a Markdown view, full screen, and a handle that moves paragraphs.
- `RichText` renders a field in React, and `formatHtml` writes it as HTML for any other storefront. Both check every link.
- The editor's texts in English and Polish.
