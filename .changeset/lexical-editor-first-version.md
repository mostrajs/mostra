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

**Fixes**
- A numbered list with a nested list has the same numbers in your storefront as in the editor. The HTML of `RichText` and `formatHtml` changes for it: the nested list is inside the `<li>` of the item before it, not in an `<li>` of its own. Your stored documents stay the same.
- A text with a tab can be saved, and your storefront shows the tab. Before, the save failed with a message about a "tab" element.
- Opening the Markdown view changes nothing in the document. It is converted at the first edit in the view.
- A Markdown heading of a level that the field does not offer stays as typed, with its `#`, when an editor pastes it or writes it in the Markdown view.
- In a field with italic and no bold, `**text**` stays as typed when an editor pastes it or writes it in the Markdown view. Before, it became italic.
- A stored document that the editor cannot read no longer breaks the Admin's page with a `TypeError`.
