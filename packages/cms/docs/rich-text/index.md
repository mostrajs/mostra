# Rich text

This page covers the `richtext` field: the editor it needs, its features, the editor's tools, and what the server checks on a save. [Rendering rich text](./rendering.md) covers rendering a document in your storefront.

A rich text field holds formatted text, which an editor writes in the Admin with a rich text editor.

The field's type is `richtext`:

```ts
// src/cms/config.ts, in a collection's or a block's fields
summary: { type: "richtext", label: "Summary" },
```

The editor is a package of its own, which you install and set in the config. [Editors](#editors) lists the packages.

- **The column.** It is a text column (`model.text()`, not `.searchable()`) that holds the document as JSON, in [the editor's format](./rendering.md#rich-text-format).
- **What you read.** The Admin and the Store API give you the document as an object.
- **Where Lexical runs.** Lexical runs in the Admin only, and loads when a form first shows a rich text field. The server checks a document against the features of its field without Lexical.
- **No stored HTML.** The plugin stores no HTML. Your storefront renders the document with the editor's renderers or your own, as [Rendering rich text](./rendering.md) shows.

A rich text field works in a collection and in a block. A table cannot show it as a column.

## Editors

| Package | Editor | Set with |
|---|---|---|
| [`@mostrajs/rich-text-lexical`](https://www.npmjs.com/package/@mostrajs/rich-text-lexical) | [Lexical](https://lexical.dev) | `lexicalEditor()` |

The rest of this page describes `@mostrajs/rich-text-lexical`. To write another one, see [An editor of your own](#an-editor-of-your-own).

### Installation

Install the package in your Medusa project:

```bash tab="npm"
npm install @mostrajs/rich-text-lexical
```

```bash tab="yarn"
yarn add @mostrajs/rich-text-lexical
```

```bash tab="pnpm"
pnpm add @mostrajs/rich-text-lexical
```

Set the editor in the CMS config. Every `richtext` field takes it:

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import { lexicalEditor } from "@mostrajs/rich-text-lexical"

export const cmsConfig = defineConfig({
  // ...module, collections
  editor: lexicalEditor(),
})
```

Then add the package to `plugins`, so the Admin has the editor:

```ts
// medusa-config.ts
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

### Editor options

- **`editor` in the config** (RichTextEditor, optional) - The editor of every `richtext` field that sets none of its own. Required when a field has no `editor`.
- **`editor` in a field** (RichTextEditor, optional) - The field's own editor. Default: the config's `editor`.

A field can take the same editor with other features, as [Choosing features](#choosing-features) shows, or another editor.

> [!WARNING]
> Each editor has a format of its own. When you change the editor of a field that has documents, convert the documents first. The new editor may not read them, and the server refuses a save in another format.

### Editor errors

Medusa does not start when the plugin finds one of these:

- A `richtext` field without an editor, of its own or in the config: `<field> is a richtext field without an editor`, followed by what to install and set.
- An `editor` that is not what an editor's package returns: `"editor" takes what the function of an editor's package returns, such as myEditor()`.

When the editor is in the config and its package is not in `plugins`, Medusa starts. In the Admin, the field then shows `Unavailable: no editor named "lexical" is registered` and keeps its value. The rest of the document can still be saved.

## Features

The features of a field set what the rich text editor offers and what the server accepts on a save. `@mostrajs/rich-text-lexical` exports a factory for each feature:

| Factory                                   | Key                 | What it adds                                                                             | Default                        |
| ----------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------- | ------------------------------ |
| `BoldFeature()`                           | `bold`              | bold text                                                                                | on                             |
| `ItalicFeature()`                         | `italic`            | italic text                                                                              | on                             |
| `UnderlineFeature()`                      | `underline`         | underlined text                                                                          | on                             |
| `StrikethroughFeature()`                  | `strikethrough`     | struck-through text                                                                      | on                             |
| `InlineCodeFeature()`                     | `inlineCode`        | code within a line of text                                                               | on                             |
| `SubscriptFeature()`                      | `subscript`         | subscript text                                                                           | on                             |
| `SuperscriptFeature()`                    | `superscript`       | superscript text                                                                         | on                             |
| `HeadingFeature({ enabledHeadingSizes })` | `heading`           | headings of the listed levels, from `h1` to `h6`, or all six when the option is left out | on, `h2` to `h4`               |
| `UnorderedListFeature()`                  | `unorderedList`     | bulleted lists, nested ones included                                                     | on                             |
| `OrderedListFeature()`                    | `orderedList`       | numbered lists, nested ones included                                                     | on                             |
| `BlockquoteFeature()`                     | `blockquote`        | quotes                                                                                   | on                             |
| `HorizontalRuleFeature()`                 | `horizontalRule`    | horizontal rules between blocks, written `---`, `***` or `___` in Markdown             | off                            |
| `LinkFeature({ linkPolicy })`             | `link`              | links whose URL the policy allows                                                        | on, by the default link policy |
| `MarkdownShortcutsFeature()`              | `markdownShortcuts` | [Markdown shortcuts](../user-guide/rich-text-editor.md#markdown-shortcuts), typed and pasted                              | on                             |
| `FullScreenFeature()`                     | `fullScreen`        | the [full-screen](../user-guide/rich-text-editor.md#full-screen) button                                                   | on                             |
| `DragHandleFeature()`                     | `dragHandle`        | the handle that [moves paragraphs](../user-guide/rich-text-editor.md#moving-paragraphs)                                   | on                             |
| `MarkdownViewFeature()`                   | `markdownView`      | the [Markdown view](#markdown-view)                                                      | off                            |

The last four add tools to [the rich text editor](#editor-tools) and change nothing a document may hold, so the server checks nothing for them.

Paragraphs, text, and line breaks need no feature.

### Choosing features

A field takes the first of these that is set:

1. the `features` of the field's own `lexicalEditor`
2. the `features` of the config's `lexicalEditor`
3. the built-in features, `DEFAULT_FEATURES` from `@mostrajs/rich-text-lexical/shared` (every feature the table marks on, headings `h2` to `h4`, and links by the default link policy)

`lexicalEditor(options)` takes one option:

- **`features`** (RichTextFeature[], or a function of { defaultFeatures, rootFeatures }, optional) - The features of the editor. Default: the built-in features in the config, and the config's features in a field.

- **A list** replaces the features it would otherwise fall back to, the editor's tools included. A field with `[BoldFeature(), ItalicFeature(), LinkFeature()]` has no Markdown shortcuts, full-screen button or drag handle.
- **A function** runs when Medusa starts. `defaultFeatures` holds the built-in features, and `rootFeatures` holds the features of the config's editor. When the config has no Lexical editor, `rootFeatures` holds the built-in features too.
- **When two features share a key**, the last one wins.

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"
import {
  BoldFeature,
  HeadingFeature,
  ItalicFeature,
  LinkFeature,
  lexicalEditor,
} from "@mostrajs/rich-text-lexical"

export const cmsConfig = defineConfig({
  // ...module, collections
  editor: lexicalEditor({
    // the built-in features, with links to https and mailto only
    features: ({ defaultFeatures }) => [
      ...defaultFeatures.filter(({ key }) => key !== "link"),
      LinkFeature({ linkPolicy: { protocols: ["https", "mailto"] } }),
    ],
  }),
})
```

```ts
// in a collection's or a block's fields
summary: {
  type: "richtext",
  label: "Summary",
  editor: lexicalEditor({
    // a list replaces the config's features
    features: [BoldFeature(), ItalicFeature(), LinkFeature()],
  }),
},
body: {
  type: "richtext",
  label: "Body",
  editor: lexicalEditor({
    // the config's features, with two heading levels
    features: ({ rootFeatures }) => [
      ...rootFeatures.filter(({ key }) => key !== "heading"),
      HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
    ],
  }),
},
```

### Feature errors

The plugin refuses the config when it finds any of these. A message names the field, or the config for the features of its editor.

- `features` that is not a list: `"features" must be a list of features, such as [BoldFeature(), LinkFeature()]`.
- A feature that is not one of the package's: `"features" must hold the package's features, such as BoldFeature()`, followed by the keys of the features.
- Feature props that are not an object: `the "<key>" feature: its props must be an object`.
- `enabledHeadingSizes` that is not a list of `h1` to `h6`: `the "heading" feature: "enabledHeadingSizes" must be a list of h1 to h6`.
- A link policy that allows no link, or lists a scheme that can run code: `the "link" feature: linkPolicy allows no link: list a protocol or set relative to true`, or `the "link" feature: linkPolicy "javascript" can run code or embed content, so no link may use it`.
- A `features` function that throws: `the "features" function threw: <its message>`.
- A `richtext` field on a `.searchable()` column: `richtext "<name>" cannot sit on a searchable column, as a search would match the JSON of its document`.

A table cannot show a `richtext` field as a column either, as [Table errors](../admin.md#table-errors) lists.

### Links

A link in rich text follows the `linkPolicy` of its link feature. The `linkPolicy` of the config applies to `url` fields only.

Each key of the feature's policy replaces the same key of the default policy, which allows `http`, `https`, `mailto`, `tel`, and relative links.

> [!WARNING]
> `LinkFeature()` without a policy uses the default policy. This holds even in a field whose feature list replaces a narrower link feature from the config.

A link opens in the same tab, or in a new tab with `target: "_blank"`. The server checks a link in rich text by the same rules as a `url` field, which [Fields](../text-and-links.md#safe-text) explains.

## Editor tools

The toolbar shows a control for each feature the field has. Four features add tools to the editor itself, and three of them are on by default:

- **`MarkdownShortcutsFeature()`** turns Markdown an editor types or pastes into what the field's other features allow. A shortcut of a feature the field lacks stays as typed.
- **`FullScreenFeature()`** adds a button that lays the editor over the whole Admin, in a disabled field too.
- **`DragHandleFeature()`** adds a handle that moves a paragraph, a heading, a list, or a quote.
- **`MarkdownViewFeature()`** adds an **Actions** menu with a view that edits the field as Markdown. A field without it shows no **Actions** menu.

A control also shows in a field without its feature while the selection sits in such a node. So an editor can remove a heading stored before the field dropped headings. [Rich text editor](../user-guide/rich-text-editor.md) in the user guide shows every tool as an editor uses it.

### Markdown view

The Markdown view is off by default. Turn it on with `MarkdownViewFeature()` in `features`, for one field as below, or for every rich text field in the config's `editor`:

```ts
// in a collection's or a block's fields
body: {
  type: "richtext",
  label: "Body",
  editor: lexicalEditor({
    // the config's features, with the Markdown view
    features: ({ rootFeatures }) => [
      ...rootFeatures,
      MarkdownViewFeature(),
    ],
  }),
},
```

The server checks nothing for the Markdown view, as it changes nothing a document may hold. A link written as `[text](url)` in the view is checked against the field's link policy when the document is saved.

## Converting a text field

You can change a field's `type` from `"text"` or `"textarea"` to `"richtext"` with no change to the model. The stored text still loads, as one paragraph per line.

> [!WARNING]
> The change breaks the storefront code that reads the field. The Store API returns the field as an object, where it returned a string. Update that code in the same release, for example with [the editor's renderers](./rendering.md).

## Document errors

The server checks every document against the features of its field, without the rich text editor. When a document breaks a rule, the server refuses it at the field with the message of the first problem, and rewrites nothing:

- A node of a type that a feature of the field would add: the feature's message, such as `Remove the headings: this field does not allow them`.
- A node the editor's package does not know: `Remove the "<type>" element: this field does not allow it`.
- A list of another kind than bulleted or numbered, such as a checklist: `Use a bulleted or a numbered list`.
- A node inside a parent that cannot hold it, such as a list inside a heading: `Move the "<type>" element out of the "<parent>" element`.
- A node more than 64 levels deep: `Move this element up: rich text nests at most 64 levels`.
- A text format that the features of the field do not add: `Remove the <format> formatting: this field does not allow it`.
- A text that is both subscript and superscript: `Use subscript or superscript, not both`.
- An inline style: `Remove the inline styles from the text`.
- An alignment: `Remove the text alignment`.
- An indent outside a list item: `Remove the indent`.
- A heading of a level the field does not offer: `Use a heading level of <levels>`, such as `Use a heading level of h2, h3 or h4`.
- A link the policy refuses: `Use a link starting with <forms>`, such as `Use a link starting with https:// or /`.
- A link that opens other than in this tab or a new one: `Open the link in this tab or in a new one`.
- A control character in the text other than a tab or a line break: `Remove the control characters from this text`, as for [any text](../text-and-links.md#safe-text).
- A value that is not a document: `This value is not a rich text document`. A node that cannot be read gives `This rich text holds an element that cannot be read`.

The plugin stores a document without text, such as an empty paragraph or only line breaks, as `null`. So, as for any field, a schema that refuses `null` makes the field required.

## An editor of your own

An editor is what a function of its package returns: an object of the type `RichTextEditor`, which `@mostrajs/cms` exports.

- **`name`** (string) - The name the Admin finds the editor under.
- **`format`** (RichTextFormat) - The functions that read and check a document. The server and the Admin run the same ones, so they import nothing of Medusa or React. None of them throws on a value it cannot read.
  - **`parse(value)`** - Returns the document that a column holds, or `null` when it is empty or cannot be read.
  - **`isDocument(value)`** - Whether a value has the shape of a document.
  - **`isEmpty(document)`** - Whether a document counts as an empty field, which the column stores as `null`.
  - **`findError(document, settings)`** - The message of the first problem, or `undefined`.
  - **`formatPlainText(document)`** - The text without formatting, one line per block.
- **`prepareSettings({ rootSettings })`** (function) - Returns the settings of a field as plain JSON, when Medusa starts. `rootSettings` holds those of the config's editor when it has the same name. It throws an `Error` for an option it cannot use, and the plugin adds the field to the message.

The package is a Medusa plugin too. Its `src/admin/cell-renderers.tsx`, which the Admin runs when it starts, registers the editor under the same name:

```ts
// src/admin/cell-renderers.tsx, in the editor's package
import { defineRichTextEditor } from "@mostrajs/cms/admin-extensions"
import { myFormat } from "../shared/my-format"

defineRichTextEditor("my-editor", {
  format: myFormat,
  load: () => import("./editor"),
})
```

`load` resolves to a module whose default export is a React component with the props `ManagerFormInputProps` of `@mostrajs/admin-ui`. It gets the field's settings in `config.settings`.
