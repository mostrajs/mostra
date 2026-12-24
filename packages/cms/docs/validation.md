# Validation

This page covers what a save checks, and the rules that check a model's fields together. [Fields](./fields.md#field-config) covers the schemas of a single field, and [Events and hooks](./events-and-hooks.md#validate-hook) your own rules that refuse a write.

## Validation scopes

A validation scope is a group of fields and areas that a save checks together. When a save changes one field of a scope, every required field of that scope must be filled. A save does not check the required fields of the other scopes. So an editor can finish one part of a document and leave another for later.

By default, each section in `admin.sections` is a scope. `validationScope` changes that:

```ts
// src/cms/config.ts, in collections, with FieldType and LayoutNodeType from "@mostrajs/cms"
{
  slug: "product_settings",
  model: ProductSettings,
  singleton: true,
  labels: {
    singular: "Product settings",
    plural: "Product settings",
  },
  admin: {
    sections: [
      {
        key: "contact",
        label: "Contact",
        fields: ["email", "phone"],
      },
      {
        key: "product",
        label: "Product",
        fields: [
          {
            type: LayoutNodeType.TABS,
            tabs: [
              { label: "Basics", fields: ["title"] },
              {
                label: "Delivery",
                validationScope: true,
                fields: ["note", "days"],
              },
            ],
          },
        ],
      },
    ],
  },
  fields: {
    email: {
      type: FieldType.TEXT,
      label: "Email",
      serverValidation: z.string(),
    },
    phone: { type: FieldType.TEXT, label: "Phone" },
    title: {
      type: FieldType.TEXT,
      label: "Title",
      serverValidation: z.string(),
    },
    note: { type: FieldType.TEXT, label: "Note" },
    days: {
      type: FieldType.NUMBER,
      label: "Days",
      serverValidation: z.number(),
    },
  },
}
```

| Where | `validationScope` | The scope |
|---|---|---|
| A collection | `ValidationScopeMode.SECTION` (the default) | Each section, without the parts that are scopes of their own |
| A collection | `ValidationScopeMode.DOCUMENT` | The whole document |
| A tab, a collapsible, or a group | `true` | That part, without the parts inside it that are scopes of their own |

A [slug](./text-and-links.md#slugs) is always a scope of its own, unless the collection has `ValidationScopeMode.DOCUMENT`. So a slug that changes requires nothing around it.

In the example, nothing is stored yet:

| The save sends | The result |
|---|---|
| `email` and `phone` | Saved, without `title` and `days`. |
| `phone` | Refused at `email`, which is in the same scope. |
| `title` | Saved, without `days`. |
| `title` and `note` | Refused at `days`. Nothing is saved. |

The fields and areas in the body decide which scopes the server checks, whether the Admin, the [Admin API](./admin-api.md#update-a-document), or a [workflow](./workflows.md#write-input) sends them. The Admin sends each scope the editor changed, whole.

### Checks per write

| Write | Checked for required fields |
|---|---|
| A save of a stored document | The scopes the save changes |
| The first save of a singleton | The scopes the save changes, and the columns that cannot be empty |
| Any save with `validationScope: ValidationScopeMode.DOCUMENT` | The whole document |
| The create of a list's document | The whole document |
| A publish | The whole document |

- **Every value the save sends** is checked for its type and format, whatever its scope.
- **In a collection with drafts**, a save requires only the fields that `serverValidation` requires. A publish also requires those of `serverPublishValidation`, and checks `minRows` and `maxRows`.
- **In a singleton**, a save checks `minRows` and `maxRows` of every area in the scopes it changes. For an area it does not send, it counts the stored blocks.
- **In a collection without drafts**, a save is live at once. So the Store API can serve a document whose required field is empty, as long as the save did not change its scope.

> [!TIP]
> If your storefront cannot show an incomplete document, set `validationScope: ValidationScopeMode.DOCUMENT` on the collection. Every save then needs the whole document. A singleton takes it only when its required fields are edited in one place, such as with `admin.edit: EditMode.PAGE`.

### Optional parts

A tab, a collapsible, or a group with `validationScope: true` can be saved empty or complete. A save is refused only while something in the part is filled and a required field of it is not. A publish and the create of a list's document still need every required field.

- **A field that holds its [default value](./fields.md#default-values)** counts as empty, and so does a switch that is off.
- **A part with a column that cannot be empty** is never optional. This is a column that is not nullable, unless its field has a `defaultValue` or is a `boolean`.

In the form, such a part says what it needs:

- **A hint** names its required fields: `If you fill in anything here, also fill in: Days`.
- **The label** of a required field shows **(Optional)** while the part is empty, or **(Required to publish)** in a collection with drafts.
- **Incomplete** shows on a tab or a collapsible while it is filled only in part.

### Validation scope errors

The plugin refuses the config in these cases:

- An unknown value on a collection: `"validationScope" needs "section" or "document"`.
- A value other than `true` on a part: `a <node> "<label>" takes "validationScope" true only`.
- The key on a part of a collection with `ValidationScopeMode.DOCUMENT`: `a <node> "<label>" takes no "validationScope", as the collection checks the whole document`.
- The key on a section, a row, or a component node: `a <node> takes no "validationScope"`. On `tabs` in place of one tab: `tabs take no "validationScope"`.
- The key on a node of a block: `a <node> "<label>" takes no "validationScope", as a block is checked whole`.
- `ValidationScopeMode.DOCUMENT` on a singleton whose required fields, or areas with `minRows`, are edited in more than one place: `"validationScope" "document" needs the required fields in one place, as their forms would block each other`.

## Model rules

A field's schemas check only that field. When a check needs several fields, such as a button label that needs a link, it is a rule of the model. Model rules go in `serverValidation` and `serverPublishValidation`, next to `fields`, on a collection or a block type. Each key takes a `z.object()` of the model's own fields, with `refine` or `superRefine`. A rule checks values and never changes them, so the object takes no transform or preprocess around it:

```ts
// src/cms/config.ts
const isButtonWithoutLink = (button: {
  cta_label: string | null
  cta_href: string | null
}): boolean => Boolean(button.cta_label) && !button.cta_href

const BUTTON_LINK_RULE = z
  .object({
    cta_label: z.string().nullable(),
    cta_href: z.string().nullable(),
  })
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

A rule runs only after every field that the save checks has passed its own checks, so no field is reported twice. It still runs while a required field of another [validation scope](#validation-scopes) is empty. A `serverPublishValidation` error appears when publishing is refused, in the same way as an error from a field's publish schema.

### Rule input

- **Every field of the model**, by name, in the same form as a field's schema gets them:
  - an empty value as `null`
  - a date as ISO text
- **A block's rule** sees only that block's fields, never the document's fields or another block's.
- **The whole document.** The rule of a collection gets the values the save sends over the stored ones, whichever scopes they are in.
- **No data.** A rule runs synchronously and sees only the values. A check against other records belongs in a `validate` hook, described in [Events and hooks](./events-and-hooks.md#validate-hook).

### Empty fields in a rule

Let a rule take `null` for every field that can be empty, with `.nullable()`. That includes a required field, in two cases:

- **The field is in an [optional part](#optional-parts).** A save can leave the whole part empty.
- **The field is in another scope than the one saved.** Nobody may have filled it yet.

This rule takes `null` for both fields, and passes while either one is empty:

```ts
// src/cms/config.ts, in a collection
serverValidation: z
  .object({
    seo_title: z.string().nullable(),
    seo_description: z.string().nullable(),
  })
  .refine(
    ({ seo_title, seo_description }) =>
      !seo_title || seo_title !== seo_description,
    {
      path: ["seo_description"],
      message: "Use a text other than the title",
    }
  ),
```

With `z.string()` in place of `z.string().nullable()`, Zod refuses the empty field before the rule runs. The save fails with Zod's own message, such as `Invalid input: expected string, received null`. In a list, a save of any other scope fails too while the field is empty.

> [!WARNING]
> Check a nullable value before you read it. A `refine` that calls a method on `null` throws, and the save answers `500`.

### Rules over several scopes

The fields of one rule can be in different scopes:

- **In a singleton**, the rule refuses a save when its `path` names a field of a scope the save changes, or no field. An error at a field of another scope waits for the save of that scope. A singleton's rule over several scopes must take `null` for each of its fields, or the plugin refuses the config. This includes a rule over a slug and another field of the same section, because a slug is a [scope of its own](#validation-scopes).
- **In a list**, the rule refuses the save whatever field its `path` names, because the form shows every field.

In a singleton, the rule also gets `null` for a stored value it can no longer read. An example is an option you removed from the config. This applies to the fields that the save does not check.

Keep fields that depend on each other in one scope, or let `path` name the field that the editor should fix.

### Error placement

- **At the field that the issue's `path` names.** In the example, the error shows under **Button link** in the block. The tab that holds the field shows the error count.
- **An issue with no field in its path** is an error of the model itself. A block's rule shows it on the block, and a document's rule shows it in the toast.

A field that a rule requires still shows **(Optional)** in its label, as the field's own schema lets it stay empty. The rule's error says when the field is needed.

> [!TIP]
> When a component hides or shows a field under the same condition that a rule checks, keep the condition in one function. Call that function from both places, as the example does with `isButtonWithoutLink`.

### Model rule errors

The plugin refuses the config in these cases, where `<key>` is `serverValidation` or `serverPublishValidation`:

- A rule that is not a `z.object()`, or has a transform or a preprocess around it: `"<key>" must be a z.object() of the model's fields, without a transform or a preprocess around it`.
- A rule that names a key that is not a field of the model: `"<key>" names "<name>", which is no field of the model`.
- A singleton's rule over several scopes that does not take `null` for one of its fields: `"<key>" reads "<field>", which is empty until its validation scope is saved, so the rule must take null for it`.
