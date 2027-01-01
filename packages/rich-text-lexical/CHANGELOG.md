# @mostrajs/rich-text-lexical

## 0.1.0

### Minor Changes

- [#109](https://github.com/mostrajs/mostra/pull/109) [`5e91574`](https://github.com/mostrajs/mostra/commit/5e915744cacab5e6e62039385e12a96f2ab22ce2) Thanks [@kriss145](https://github.com/kriss145)! - The Lexical rich text editor for the `richtext` fields of `@mostrajs/cms`: the editor in the Admin, the checks on the server, and the renderers for your storefront.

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

### Patch Changes

- Updated dependencies [[`a81ab68`](https://github.com/mostrajs/mostra/commit/a81ab6825eca582cc9d3eb4319cd6ab1ef751744), [`ac66cc8`](https://github.com/mostrajs/mostra/commit/ac66cc8d4f9d5cfb2b594476ec680f797ae13770), [`9082a87`](https://github.com/mostrajs/mostra/commit/9082a8790211f3237b1841e4af7c0d092f898e59), [`065d54a`](https://github.com/mostrajs/mostra/commit/065d54ac921f99849b1796d0e122e0238a7eeea1), [`25b4bf5`](https://github.com/mostrajs/mostra/commit/25b4bf5cc0317f51882b876b5b285299c4731774), [`e80520a`](https://github.com/mostrajs/mostra/commit/e80520a1a6926b546345f655fe8121694fad478c), [`7211f9b`](https://github.com/mostrajs/mostra/commit/7211f9b22b4656d2c9a150b41e8c463088927747), [`5e91574`](https://github.com/mostrajs/mostra/commit/5e915744cacab5e6e62039385e12a96f2ab22ce2)]:
  - @mostrajs/admin-ui@0.1.1
  - @mostrajs/cms@0.7.0
