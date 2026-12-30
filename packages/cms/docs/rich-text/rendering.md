# Rendering rich text

This page shows what a rich text field holds when your storefront reads it, and how the renderers of `@mostrajs/rich-text-lexical` turn it into React or HTML. [Rich text](./index.md) covers how you configure the field and what the server accepts.

## Installation

Your storefront installs the same packages as your backend. The renderers take their link checks from `@mostrajs/cms`:

```bash tab="npm"
npm install @mostrajs/cms @mostrajs/rich-text-lexical
```

```bash tab="yarn"
yarn add @mostrajs/cms @mostrajs/rich-text-lexical
```

```bash tab="pnpm"
pnpm add @mostrajs/cms @mostrajs/rich-text-lexical
```

The peer dependencies of both packages on Medusa are optional, so the storefront gets no Medusa package. It does get Lexical, the Admin's rich text editor, in its `node_modules`. Your storefront imports only `@mostrajs/rich-text-lexical/shared/renderers/react`, `@mostrajs/rich-text-lexical/shared` or `@mostrajs/cms/shared`, so Lexical never reaches its bundle.

These entry points need TypeScript 5.0 or later, with `moduleResolution` set to `bundler`, `node16`, or `nodenext`.

## React

`RichText` from `@mostrajs/rich-text-lexical/shared/renderers/react` renders the value of a rich text field. Pass it the value as the Store API returns it:

```tsx
import { RichText } from "@mostrajs/rich-text-lexical/shared/renderers/react"

export default function Page({ page }) {
  return <RichText value={page.body} />
}
```

`RichText` holds no hook and no client code, so it renders in a React Server Component as well as in a client component. It works in a React app on React 18.3 or 19, and is checked in Next.js.

It takes these props:

- **`value`** (unknown) - The value as the Store API returns it, or the column's JSON text.
- **`components`** (ReactRichTextComponents, optional) - Your own components for the elements of a key.
- **`linkPolicy`** (LinkPolicy, optional) - Renders only the links this policy allows, besides the safety check every link passes.
- **`onUnknownNode`** (function or false, optional) - Called as `(node) => void` with each node type the renderer does not know, once each time you render a document. `false` turns the warning off. Default: a warning in the console.

### React components

`components` replaces an element by its key. The keys are `paragraph`, `heading`, `quote`, `list`, `listitem`, `link`, `linebreak`, `horizontalRule`, `bold`, `italic`, `underline`, `strikethrough`, `subscript`, `superscript`, and `inlineCode`. A component gets these props:

- **`tag`** - The element rendered by default, such as `h2` or `ol`.
- **`attributes`** - The element's attributes, already checked. A link's hold `href`, `title` when the link has one, and `target` and `rel` when the editor chose a new tab.
- **`children`** - The element's content.
- **`node`** - The node as it is stored, for a component that needs more of it.

React escapes what it renders, so the attributes go in as they are:

```tsx
import Link from "next/link"
import { RichText } from "@mostrajs/rich-text-lexical/shared/renderers/react"

export default function Page({ page }) {
  return (
    <RichText
      value={page.body}
      components={{
        link: ({ attributes, children }) => (
          <Link {...attributes} href={attributes.href}>
            {children}
          </Link>
        ),
        heading: ({ tag, children }) => {
          const Heading = tag as "h2"
          return (
            <Heading className="text-2xl font-semibold">
              {children}
            </Heading>
          )
        },
      }}
    />
  )
}
```

## HTML

`formatHtml` from `@mostrajs/rich-text-lexical/shared` turns the value of a rich text field into HTML, for a storefront that is not built with React. Pass it the value as the Store API returns it, or the column's JSON text:

```ts
import { formatHtml } from "@mostrajs/rich-text-lexical/shared"

const html = formatHtml(page.body)
```

The function runs on the server and in a browser. Your framework then writes the HTML into the page:

- **Astro:** `<div set:html={html} />`
- **Vue:** `<div v-html="html" />`
- **Svelte:** `{@html html}`

The HTML is safe to write as it is. Every text and every attribute is escaped, so `<script>` in a text shows as text. An empty or unreadable value, such as `null`, gives an empty text.

### HTML options

`formatHtml(value, options)` takes these options:

- **`components`** (HtmlComponents, optional) - Your own HTML for the elements of a key. See [Custom HTML](#custom-html).
- **`linkPolicy`** (LinkPolicy, optional) - Renders only the links this policy allows, besides the safety check every link passes.
- **`onUnknownNode`** (function or false, optional) - Called as `(node) => void` with each node type the renderer does not know, once each time you render a document. `false` turns the warning off. Default: a warning in the console.

### Custom HTML

`components` replaces the HTML of an element by its key, with the keys of [React components](#react-components). Each component is a function that returns the element's HTML:

```ts
import { escapeHtml } from "@mostrajs/cms/shared"
import { formatHtml } from "@mostrajs/rich-text-lexical/shared"

const html = formatHtml(page.body, {
  components: {
    // target, rel, and title are left out here
    link: ({ attributes, children }) =>
      `<a class="text-link" href="${escapeHtml(attributes.href)}">${children}</a>`,
  },
})
```

A component gets these values:

- **`tag`** - The element written by default, such as `h2` or `ol`.
- **`attributes`** - The element's attributes as raw text, such as `href`. Escape each one you write with `escapeHtml`.
- **`children`** - The element's content, already rendered and escaped.
- **`node`** - The node as it is stored, for a component that needs more of it.

The HTML your component returns is written as it is.

## Output

`RichText` and `formatHtml` write the same elements, by the table in [Rich text format](#rich-text-format).

### Links

Every link passes a safety check before it is written. The check does not depend on the field's link policy, which the server enforced when the editor saved the document. It refuses:

- the schemes `javascript:`, `data:`, and `vbscript:`, in any case
- a space, a backslash, or a control character in the URL
- a URL that starts with `//`, which leaves your site
- an `http:` or `https:` URL without a host after `//`, or a scheme with nothing after it
- a link without a scheme that does not start with `/`, `#`, or `?`
- an empty URL

Any other scheme passes, such as `mailto:` or `sms:`, and so does a relative link that starts with `/`, `#`, or `?`. A refused link is written as its text, without `<a>`.

A link with `target` `_blank` gets `rel="noopener noreferrer"`. The renderers ignore a `rel` stored in the document.

### Unknown nodes

In practice, a node the renderer does not know comes from a backend on a newer version of the package than your storefront. The renderer writes the node's children, and logs a warning like this one:

```text
[rich-text-lexical] A rich text node "table" is not one this renderer knows, or breaks the format's shape. Its children render without it. The storefront may hold an older @mostrajs/rich-text-lexical than the backend.
```

The renderer warns once for each node type, each time you render a document. Update `@mostrajs/rich-text-lexical` in your storefront to render the new node. To handle the warning yourself, pass `onUnknownNode`. To turn it off, pass `onUnknownNode: false`.

A node that breaks the format's shape, such as a heading whose level HTML does not have, is handled the same way. A text format the renderer does not know, such as highlight, renders as plain text, without a warning.

A document nested more than 64 levels deep is handled differently. The renderer drops the nodes below that level, text included, and warns once:

```text
[rich-text-lexical] A rich text document nests deeper than 64 levels. The nodes below that level are not rendered.
```

## Rich text format

The Store API returns the document as an object. Its shape is the format of `@mostrajs/rich-text-lexical`. The package's renderers read it, and so does a renderer of your own:

```json
{
  "root": {
    "type": "root",
    "children": [
      {
        "type": "heading",
        "tag": "h2",
        "children": [
          {
            "type": "text",
            "text": "Opening hours",
            "format": 0
          }
        ]
      },
      {
        "type": "paragraph",
        "children": [
          {
            "type": "text",
            "text": "Open ",
            "format": 0
          },
          {
            "type": "text",
            "text": "every day",
            "format": 1
          },
          {
            "type": "linebreak"
          },
          {
            "type": "link",
            "url": "/contact",
            "target": "_blank",
            "children": [
              {
                "type": "text",
                "text": "Contact us",
                "format": 0
              }
            ]
          }
        ]
      },
      {
        "type": "list",
        "listType": "bullet",
        "children": [
          {
            "type": "listitem",
            "children": [
              {
                "type": "text",
                "text": "Monday to Friday",
                "format": 0
              }
            ]
          }
        ]
      }
    ]
  }
}
```

The example shows the keys a renderer reads. Each node also carries keys that the rich text editor uses for itself, such as `version`.

| Node `type` | Keys to read | Rendered as |
|---|---|---|
| `root` | `children`, the blocks of the document | its children |
| `paragraph` | `children` | `<p>` |
| `heading` | `tag` (the level) and `children` | `<h1>` to `<h6>`, by `tag` |
| `quote` | `children` | `<blockquote>` |
| `list` | `listType` (`bullet` or `number`), `start`, and `children` (the `listitem` nodes) | `<ul>`, or `<ol>` with `start` when it is greater than 1 |
| `listitem` | `children` | `<li>` |
| `link`, `autolink` | `url`, `target`, `title`, and `children` | `<a>`, when the URL is safe |
| `linebreak` | none | `<br>` |
| `horizontalrule` | none | `<hr>` |
| `text` | `text` and `format`, whose bits are the text formats: `1` bold, `2` italic, `4` strikethrough, `8` underline, `16` inline code, `32` subscript, `64` superscript | the text, in `<strong>`, `<em>`, `<u>`, `<s>`, `<sub>` or `<sup>`, and `<code>`, nested in that order from the outside |

The format grows only by addition. Each new node type or text format comes with a new feature of the rich text editor. No node type or key is renamed or removed. A new version of the package renders every node it adds, so a renderer is never behind the editor of the same version.

The types `RichTextDocument` and `RichTextNode`, from `@mostrajs/rich-text-lexical/shared`, describe a document:

```ts
type RichTextNode = {
  type: string
  children?: RichTextNode[]
  [key: string]: unknown
}

type RichTextDocument = {
  root: RichTextNode & { type: "root"; children: RichTextNode[] }
}
```

## Helpers

`@mostrajs/rich-text-lexical/shared` holds the helpers below. They run on the server and in a browser.

### `buildRenderTree(value, options)`

Returns the nodes that `formatHtml` writes, as a `RenderNode[]`. Use it to write a renderer of your own, for a framework the package has no renderer for. It takes the value and the options `linkPolicy` and `onUnknownNode`, as `formatHtml` does:

```ts
import { buildRenderTree } from "@mostrajs/rich-text-lexical/shared"

const nodes = buildRenderTree(page.body)
```

In the tree, every tag and attribute is decided and every link is checked. It keeps every node the renderer does not know, with its children:

```ts
// RenderNode, from @mostrajs/rich-text-lexical/shared
type RenderNode =
  | { kind: "text"; text: string }
  | {
      kind: "element"
      key: RenderKey
      tag: string
      attributes: Record<string, string>
      children: RenderNode[]
      node: RichTextNode
    }
  | { kind: "unknown"; node: RichTextNode; children: RenderNode[] }
```

- **`kind: "text"`** - A text, raw. Escape it when you write it.
- **`kind: "element"`** - An element. `key` is the key of `components`, described in [React components](#react-components), `tag` the default element, and `attributes` the raw attributes to escape.
- **`kind: "unknown"`** - A node the renderer does not know. Write its children.

### `parseDocument(value)`

Returns the document that a field holds:

```ts
import { parseDocument } from "@mostrajs/rich-text-lexical/shared"

const summary = parseDocument(page.summary)
```

- **A document** is returned as it is.
- **JSON from the column** is parsed into a document.
- **Plain text** becomes one paragraph per line. This also covers a column that held plain text before its field became a rich text field.
- **An empty text or `null`** gives `null`.

### Other rich text helpers

| Function | Returns | Description |
|---|---|---|
| `formatPlainText(document)` | a text | The text without formatting, one line per block and per list item (for a meta description, for example), or an empty text for `null`. |
| `isDocumentEmpty(document)` | a boolean | Whether a document holds no text. |
| `validateDocument(document, { features })` | `RichTextError[]`, each `{ path, message }` | The errors a save would return, each with the path to its node. |
| `findFeature(features, key)` | a feature, or `undefined` | The feature with that key, including its options. |
| `DEFAULT_FEATURES` | a list of features | The built-in features. |
| `HEADINGS` | a list of levels | The heading levels. |

The helpers that make any value safe to write into HTML, `escapeHtml`, `isSafeLinkUrl`, and `sanitizeUrl`, are in [Fields](../text-and-links.md#rendering-links).
