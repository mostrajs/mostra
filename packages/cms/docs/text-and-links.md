# Text and links

This page covers the fields that hold text: `text`, `textarea`, `slug`, and `url`. It explains how a slug fills, how a link is checked, and how the plugin keeps text safe. [Fields](./fields.md) covers the config every field shares.

## Slugs

A `slug` field builds a URL's last part from another text field of the same model, its `from` field:

```ts
// src/cms/config.ts, in a collection's or a block's fields
slug: { type: "slug", label: "Slug", from: "title", serverPublishValidation: z.string() },
```

| Option | Type | Default | Description |
|---|---|---|---|
| `from` | `string` | Required | The `text` or `textarea` field the slug is built from. |
| `serverTransform` | `(text: string) => string` | `normalizeSlug` | Builds the slug from the text of `from`, on the server. |
| `admin.lockOnEdit` | `boolean` | `true` | Locks the slug on an existing document until the editor unlocks it, so a document's address does not change by mistake. The server takes a changed slug either way. |

How a slug fills:

- **In the Admin**, the slug follows the `from` field as the editor types, built with `normalizeSlug`.
- **On the server**, a slug that a save sends empty is filled from `from` through `serverTransform`. When a unique index covers the slug and the value is taken, the server takes the first free form: `-2`, `-3`, and so on. [Unique values](./models.md#unique-values) explains the index. A slug the save sends is kept as it is. A save of an existing document also fills a slug that is stored empty. It uses the stored `from` field when the save does not send one.
- **A slug is checked on its own.** Filling or changing it does not require the fields around it. The exception is a collection that checks the [whole document](./validation.md#validation-scopes) at every save.
- **Every slug** must pass the slug format, lowercase letters, digits, and single hyphens, or the save fails at the field with `Use lowercase letters, digits and hyphens`.

`normalizeSlug(text)`, from `@mostrajs/cms/shared`, drops diacritics, lowercases the text, and joins its letters and digits with single hyphens: `normalizeSlug("Café au lait")` returns `"cafe-au-lait"`. The Store API reads a document by its slug at `/store/cms/<collection>/slug/<slug>`, as [Store API](./store-api.md#get-a-document-by-slug) shows.

### Slug errors

- A slug field that is not on a text column: `slug "<name>" needs a text column`.
- A `from` that is not a text column: `slug "<name>" is built from "<from>", which is not a text column`.
- A `from` that is a `url` field: `slug "<name>" is built from "<from>", a url field, whose links make no slug`.
- A `from` that is a `richtext` field: `slug "<name>" is built from "<from>", a richtext field, whose document makes no slug`.
- A `serverTransform` that is not a function: `slug "<name>" has a "serverTransform" that is not a function`.

## Safe text

On every save, the server refuses a text value that holds a control character (`U+0000` to `U+001F`, and `U+007F`). It shows the error at the field. This covers:

- text and textarea values
- list items
- media values
- combobox values from a hook
- the text in a rich text document

A textarea and a rich text document keep their tabs and line breaks. The server changes nothing else. It trims nothing and removes no HTML, because `a < b` is content.

> [!WARNING]
> Escape text where you show it (React does this for you), and never write it as HTML.

## URL fields

A link belongs in a `url` field, on a text column:

```ts
// src/cms/config.ts
import { defineConfig } from "@mostrajs/cms"

export const cmsConfig = defineConfig({
  // ...module, collections
  // every url field, unless it sets its own; this is the default
  linkPolicy: { protocols: ["http", "https", "mailto", "tel"], relative: true },
  blocks: [
    {
      slug: "hero",
      // ...model, labels
      fields: {
        cta_href: { type: "url", label: "Button link" },
        // its own links, each key over the config's
        partner_url: {
          type: "url",
          label: "Partner",
          linkPolicy: { protocols: ["https"], relative: false },
        },
      },
    },
  ],
})
```

A link policy is a `LinkPolicy`, exported from `@mostrajs/cms/shared`:

```ts
type LinkPolicy = {
  protocols: string[]
  relative: boolean
}
```

| Option                        | Type                  | Default                                              | Description                                                                 |
| ----------------------------- | --------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------- |
| `linkPolicy` in the config    | `Partial<LinkPolicy>` | `http`, `https`, `mailto`, `tel`, and relative links | The links every `url` field takes, unless the field sets its own.           |
| `linkPolicy` in a `url` field | `Partial<LinkPolicy>` | the config's                                         | The links this field takes, each key overriding the same key of the config. |

A relative link starts with `/`, `#`, or `?`. The `linkPolicy` of the config applies to `url` fields only. Links in rich text follow their own policy, set on [the link feature](./rich-text/index.md#links).

### Link errors

The server refuses these at the field:

- a link with a space, a backslash, or a control character
- `//host`
- any scheme the policy does not list
- `javascript:`, `data:`, and `vbscript:`, always, because no policy may list them

A link that is already stored is returned as it is. The next save is refused until the link is fixed.

### Rendering links

In the storefront, pass every stored link through `sanitizeUrl`. It returns `#` for a link the policy refuses, such as one saved before the policy narrowed, or one written outside the plugin:

```tsx
import { sanitizeUrl } from "@mostrajs/cms/shared"

// a url field holds null when it is empty
{
  block.cta_href && <a href={sanitizeUrl(block.cta_href)}>{block.cta_label}</a>
}
```

| Function                    | Returns               | Description                                                                                                                                                          |
| --------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sanitizeUrl(url, policy?)` | the link, or `#`      | Checks the link against the default policy, or against the policy you pass as the second argument.                                                                   |
| `isSafeLinkUrl(url)`        | a boolean             | Whether a link is safe to write whatever its field's policy, as the rich text renderers check every link. See [Rendering rich text](./rich-text/rendering.md#links). |
| `escapeHtml(text)`          | a text                | The text with `&`, `<`, `>`, `"`, and `'` written as entities, for any value you write into an element or a quoted attribute.                                        |
| `validateUrl(url, policy)`  | `true` or the message | Checks a link against a policy.                                                                                                                                      |
| `DEFAULT_LINK_POLICY`       | a `LinkPolicy`        | The default policy, as in the config above.                                                                                                                          |

> [!NOTE]
> `@mostrajs/cms/shared` loads in a browser, because it imports nothing from Medusa.
