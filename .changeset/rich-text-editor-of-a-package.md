---
"@mostrajs/cms": minor
---

The rich text editor is a package of its own, so a project with `richtext` fields installs `@mostrajs/rich-text-lexical` and sets it as `editor` in the config.

**Breaking: The rich text editor is a package of its own**

> Affects projects with a `richtext` field, and storefronts that render rich text with the plugin's renderers. Without an editor, Medusa does not start.

Install the editor in your backend, and in your storefront when it renders rich text:

```bash
npm install @mostrajs/rich-text-lexical
```

Set it in the config, and add it to `plugins`:

```ts
// src/cms/config.ts, before
import { defineConfig, HeadingFeature } from "@mostrajs/cms"

defineConfig({
  richText: {
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      HeadingFeature({ enabledHeadingSizes: ["h2"] }),
    ],
  },
})

// after
import { defineConfig } from "@mostrajs/cms"
import { HeadingFeature, lexicalEditor } from "@mostrajs/rich-text-lexical"

defineConfig({
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      HeadingFeature({ enabledHeadingSizes: ["h2"] }),
    ],
  }),
})
```

```ts
// medusa-config.ts
plugins: [
  { resolve: "@mostrajs/cms", options: { config: cmsConfig } },
  "@mostrajs/rich-text-lexical",
],
```

Without `richText` in your config, write `editor: lexicalEditor()`. A field with `features` of its own takes an editor too:

```ts
// before
body: { type: "richtext", label: "Body", features: [BoldFeature()] },

// after
body: {
  type: "richtext",
  label: "Body",
  editor: lexicalEditor({ features: [BoldFeature()] }),
},
```

In your storefront, change the imports:

```ts
// before
import { formatHtml } from "@mostrajs/cms/shared/rich-text"
import { RichText } from "@mostrajs/cms/shared/rich-text/renderers/react"

// after
import { formatHtml } from "@mostrajs/rich-text-lexical/shared"
import { RichText } from "@mostrajs/rich-text-lexical/shared/renderers/react"
```

Your documents, your tables and the answers of the Store API stay the same, and there is no migration.

**Highlight: An editor of your own**

The config takes any editor that fits the types `RichTextEditor` and `RichTextFormat` of `@mostrajs/cms`. Its package registers the Admin's part with `defineRichTextEditor` of `@mostrajs/cms/admin-extensions`.

**Behaviour changes - read before upgrading**
- `richText` of the config and `features` of a `richtext` field are gone. The same options go to `lexicalEditor({ features })`, on `editor` of the config or of the field.
- The feature factories, such as `BoldFeature`, `findFeature`, and the types of features and documents come from `@mostrajs/rich-text-lexical`. The type `RichTextConfig` is gone.
- The entries `@mostrajs/cms/shared/rich-text` and `@mostrajs/cms/shared/rich-text/renderers/react` are gone. Import the same names from `@mostrajs/rich-text-lexical/shared` and `@mostrajs/rich-text-lexical/shared/renderers/react`.
- Without the editor in `plugins`, the Admin shows a message in place of each `richtext` field and keeps its value.
- In `GET /admin/cms/collections`, a `richtext` field has `editor` and `editorSettings` in place of `features`.
