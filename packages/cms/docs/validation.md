# Validation

This page covers rules that check a model's fields together. [Fields](./fields.md#field-config) covers the schemas of a single field, and [Events and hooks](./events-and-hooks.md#validate-hook) your own rules that refuse a write.

## Model rules

A field's schemas check only that field. When a check needs several fields, such as a button label that needs a link, it is a rule of the model. Model rules go in `serverValidation` and `serverPublishValidation`, next to `fields`, on a collection or a block type. Each key takes a Zod object schema over the model's own fields:

```ts
// src/cms/config.ts
const isButtonWithoutLink = (button: { cta_label: string | null; cta_href: string | null }): boolean =>
  Boolean(button.cta_label) && !button.cta_href

const BUTTON_LINK_RULE = z
  .object({ cta_label: z.string().nullable(), cta_href: z.string().nullable() })
  .refine((button) => !isButtonWithoutLink(button), {
    path: ["cta_href"],
    message: "Add a link for the button",
  })

{
  slug: "image_text",
  model: ContentBlockImageText,
  fields: { /* ... */ },
  serverPublishValidation: BUTTON_LINK_RULE,
}
```

### Rule timing

| Rule | Runs |
|---|---|
| `serverValidation` | Every time a document is saved, drafts included, and in the Admin's live validation while the editor types. |
| `serverPublishValidation` | In addition to `serverValidation` when a document is published, and at every save in a collection without drafts, which is live at once. |

A rule runs only after every field of the model has passed its own checks, so no field is reported twice. A `serverPublishValidation` error appears when publishing is refused, in the same way as an error from a field's publish schema.

### Rule input

- **Every field of the model**, by name, in the same form as a field's schema gets them:
  - an empty value as `null`
  - a date as ISO text
- **A block's rule** sees only that block's fields, never the document's fields or another block's.
- **No data.** A rule runs synchronously and sees only the values. A check against other records belongs in a [`validate` hook](./events-and-hooks.md#validate-hook).

### Error placement

- **At the field that the issue's `path` names.** In the example, the error shows under **Button link** in the block. The tab that holds the field shows the error count.
- **An issue with no field in its path** is an error of the model itself. A block's rule shows it on the block, and a document's rule shows it in the toast.

A field that a rule requires still shows **(Optional)** in its label, as the field's own schema lets it stay empty. The rule's error says when the field is needed.

> [!TIP]
> When a component hides or shows a field under the same condition that a rule checks, keep the condition in one function. Call that function from both places, as the example does with `isButtonWithoutLink`.

### Model rule errors

- **The rule does not describe an object.**
- **The rule names a key that is not a field of the model.**
