# Rich text

This page covers the `richtext` field: its features, the editor's tools, and what the server checks on a save. [Rendering rich text](./rendering.md) covers rendering a document in your storefront.

A rich text field holds formatted text, which an editor writes in the Admin with a rich text editor.

The field's type is `richtext`, and the editor is built on [Lexical](https://lexical.dev):

```ts
// src/cms/config.ts, in a collection's or a block's fields
summary: { type: "richtext", label: "Summary" },
```

- **The column.** It is a text column (`model.text()`, not `.searchable()`) that holds the document as JSON, in [the plugin's rich text format](./rendering.md#rich-text-format).
- **What you read.** The Admin and the Store API give you the document as an object.
- **Where Lexical runs.** Lexical runs in the Admin only. The server checks a document against the features of its field without Lexical.
- **No stored HTML.** The plugin stores no HTML. Your storefront renders the document with the plugin's renderers or your own, as [Rendering rich text](./rendering.md) shows.

A rich text field works in a collection and in a block. A table cannot show it as a column.

## Features

The features of a field set what the rich text editor offers and what the server accepts on a save. `@mostrajs/cms` exports a factory for each feature:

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

1. the field's own `features`
2. the config's `richText.features`
3. the built-in features, `DEFAULT_FEATURES` from `@mostrajs/cms/shared/rich-text` (every feature the table marks on, headings `h2` to `h4`, and links by the default link policy)

| Option                            | Type                                                                      | Default                          | Description                                          |
| --------------------------------- | ------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------- |
| `richText.features` in the config | `RichTextFeature[]`, or a function of `{ defaultFeatures }`               | the built-in features            | The features of every rich text field in the config. |
| `features` in a field             | `RichTextFeature[]`, or a function of `{ defaultFeatures, rootFeatures }` | the config's `richText.features` | The field's own features.                            |

- **A list** replaces the features it would otherwise fall back to, the editor's tools included. A field with `[BoldFeature(), ItalicFeature(), LinkFeature()]` has no Markdown shortcuts, full-screen button or drag handle.
- **A function** runs once, when the plugin reads the config. `defaultFeatures` holds the built-in features, and `rootFeatures` holds the features of the config.
- **When two features share a key**, the last one wins.

```ts
// src/cms/config.ts
import {
  BoldFeature,
  HeadingFeature,
  ItalicFeature,
  LinkFeature,
  defineConfig,
} from "@mostrajs/cms"

export const cmsConfig = defineConfig({
  // ...module, collections
  richText: {
    // the built-in features, with links to https and mailto only
    features: ({ defaultFeatures }) => [
      ...defaultFeatures.filter(({ key }) => key !== "link"),
      LinkFeature({ linkPolicy: { protocols: ["https", "mailto"] } }),
    ],
  },
})
```

```ts
// in a collection's or a block's fields
summary: {
  type: "richtext",
  label: "Summary",
  // a list replaces the config's features
  features: [BoldFeature(), ItalicFeature(), LinkFeature()],
},
body: {
  type: "richtext",
  label: "Body",
  // the config's features, with two heading levels
  features: ({ rootFeatures }) => [
    ...rootFeatures.filter(({ key }) => key !== "heading"),
    HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
  ],
},
```

### Feature errors

The plugin refuses the config when it finds any of these. A message names the field, or `richText` for the config's features.

- `features` that is not a list: `"features" must be a list of features, such as [BoldFeature(), LinkFeature()]`.
- A feature that is not one of the plugin's: `"features" must hold the plugin's features, such as BoldFeature()`, followed by the keys the plugin knows.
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

The Markdown view is off by default. Turn it on with `MarkdownViewFeature()` in `features`, for one field as below, or for every rich text field in the config's `richText.features`:

```ts
// in a collection's or a block's fields
body: {
  type: "richtext",
  label: "Body",
  // the config's features, with the Markdown view
  features: ({ rootFeatures }) => [...rootFeatures, MarkdownViewFeature()],
},
```

The server checks nothing for the Markdown view, as it changes nothing a document may hold. A link written as `[text](url)` in the view is checked against the field's link policy when the document is saved.

## Converting a text field

You can change a field's `type` from `"text"` or `"textarea"` to `"richtext"` with no change to the model. The stored text still loads, as one paragraph per line.

> [!WARNING]
> The change breaks the storefront code that reads the field. The Store API returns the field as an object, where it returned a string. Update that code in the same release, for example with [the plugin's renderers](./rendering.md).

## Document errors

The server checks every document against the features of its field, without the rich text editor. When a document breaks a rule, the server refuses it at the field with the message of the first problem, and rewrites nothing:

- A node of a type that a feature of the field would add: the feature's message, such as `Remove the headings: this field does not allow them`.
- A node the plugin does not know: `Remove the "<type>" element: this field does not allow it`.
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
