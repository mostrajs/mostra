# Fields

This page covers the field types and the config every field shares: required fields, editor hints, and the Store API. Other pages cover the rest:

- Text, slugs, and links are in [Text and links](./text-and-links.md).
- Select and combobox fields are in [Select and combobox](./options/index.md).
- Relationships are in [Relationships](./relationships.md).
- Rules that span several fields are in [Validation](./validation.md).
- Inputs of your own are in [Field components](./field-components.md).
- Media fields and their providers are in [Media](./media/index.md).
- Rich text fields are in [Rich text](./rich-text/index.md).

## Field types

A field's `type` sets what the Admin shows and which column type the field needs in your model. When it reads the config, the plugin checks the column of each field and refuses a field whose column has another type.

| `type` | Column | What the Admin shows |
|---|---|---|
| `text` | `model.text()` | a one-line input |
| `textarea` | `model.text()` | a multi-line input |
| `number` | `model.number()`, `model.float()` or `model.bigNumber()` | a number input |
| `boolean` | `model.boolean()` | a switch |
| `date` | `model.dateTime()` | a date input (schemas and the APIs get the value as ISO text) |
| `select` | `model.text()` or `model.enum([...])` | a dropdown of the options listed in the config (see [Select and combobox](./options/index.md)) |
| `combobox` | `model.text()` or `model.enum([...])`, or `model.array()` with `multiple: true` | a searchable list of the options from the config or from a hook (see [Select and combobox](./options/index.md)) |
| `text_list` | `model.array()` | a list of texts, entered as chips |
| `slug` | `model.text()` | an input that fills from the `from` field as the editor types. On an existing document, it stays locked until the editor unlocks it (see [Slugs](./text-and-links.md#slugs)). |
| `media` | `model.text()` for one file, or `model.array()` with `multiple: true` for several | a picker of the files from the media provider (see [Media](./media/index.md)) |
| `url` | `model.text()` | a link input checked against a link policy (see [Safe text](./text-and-links.md#safe-text)) |
| `richtext` | `model.text()`, not `.searchable()`, holding the document as JSON | a rich text editor (see [Rich text](./rich-text/index.md)) |
| `relationship` | the foreign key of a `belongsTo`, such as `category_id` | a text input for the id, or the combobox of your hook (see [Relationships](./relationships.md)) |

A `textarea` is a text field shown on several lines. Everything this page says about text fields applies to it too.

## Field config

In the CMS config, the `fields` of a collection or a block make up its form:

```ts
// src/cms/config.ts, in a collection's or a block's fields
seo_title: {
  type: "text",
  label: "SEO title",
  serverValidation: z.string().max(70, "Use at most 70 characters").nullish(),
  serverPublishValidation: z.string(),
  admin: { recommendedLength: 60, placeholderFrom: "title" },
},
```

Each key of a field belongs to one group. Where the key sits in the field config tells you where it takes effect:

| Group                             | Keys                                                                                                    | Where it works                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Data rules, at the top            | `type`, `label`, `options`, `from`, `multiple`, `max`, `stores`, `linkPolicy`, `features`, `relationTo` | The server enforces them on every save, and the Admin mirrors them for the editor.                                              |
| Server functions, named `server*` | `serverValidation` and `serverPublishValidation` (Zod schemas), `serverTransform` (for a slug)          | The server only. The Admin marks a field as required when the schemas require it, and shows their messages as the editor types. |
| Admin code, referenced by name    | `options: { hook }`, and a layout node `{ type: "component" }`                                          | Your own Admin code. The server checks only the type of the value.                                                              |
| Editor hints, under `admin`       | `description`, `recommendedLength`, `placeholderFrom`, `lockOnEdit`, `mimeTypes`, `clearable`           | The Admin only. Nothing here changes what the server accepts on a save.                                                         |
| Store API, under `store`          | `hidden`, `filterable`                                                                                  | How the field behaves in the Store API (see [Store config](#store-config)).                                 |

When the Admin must act on a rule, such as a limit it enforces in the input, make it a data rule (`max`). When a message is enough, make it a schema.

### Required fields

The schemas also decide whether a field must be filled:

- **`serverValidation`** runs every time a document is saved, drafts included.
- **`serverPublishValidation`** also runs, but only when a document is published.

A schema gets the value of the field after the plugin has checked it against the field type (a date arrives as ISO text). When the field is empty, the schema gets `null`, so a schema that refuses `null` makes the field required. In the example above:

- `z.string()` makes the SEO title required to publish.
- `.nullish()` lets a draft leave it empty.

A format rule without `.nullish()` makes the field required on every save. The Admin shows this by dropping `(Optional)` from the label.

A field with no schema may stay empty. If the database requires the column, give the field a `serverValidation` that refuses `null`.

When a schema refuses an empty value, the Admin and the server show `Required`. To show your own message, give it to the schema, as in `z.string({ error: "Add a title" })`.

Every kind of field takes the schemas. The base schema depends on the value the field holds:

| Field                                                       | Schema                |
| ----------------------------------------------------------- | --------------------- |
| a select, a date, or a combobox or media field of one value | `z.string()`          |
| a list                                                      | `z.array(z.string())` |
| a boolean                                                   | `z.boolean()`         |
| a number                                                    | `z.number()`          |

[Media](./media/index.md) covers the rest of a media field, including `stores` and the providers.

### Editor hints

The keys under a field's `admin` help the editor and change nothing a save accepts:

| Option | Field types | Type | Description |
|---|---|---|---|
| `admin.description` | every type | `ConfigText` | A text under the field's label. |
| `admin.recommendedLength` | `text`, `textarea` | `number` | Shows a character counter under the input, which warns past this number. A save is never refused for it, so a hard limit belongs in `serverValidation`. |
| `admin.placeholderFrom` | `text`, `textarea` | `string` | Another `text` or `textarea` field of the same model, whose value the field shows as its placeholder while it is empty. The empty value is what a save stores. |
| `admin.lockOnEdit` | `slug` | `boolean` | See [Slugs](./text-and-links.md#slugs). |
| `admin.mimeTypes` | `media` | `string[]` | See [Media](./media/index.md#file-types). |
| `admin.clearable` | `select`, `combobox` | `boolean` | See [Emptying the field](./options/index.md#emptying-the-field). |

A field drawn by your own [component](./field-components.md) shows neither the counter nor the placeholder.

## Store config

The `store` config of a field sets what the field does in the Store API, as `admin` sets what it does in the Admin. A field of a block takes `store` too.

```ts
// exported from @mostrajs/cms
type FieldStoreConfig = {
  hidden?: true
  filterable?: true
}
```

| Option | Type | Default | Description |
|---|---|---|---|
| `hidden` | `true` | public | Keeps the field out of every Store API answer. |
| `filterable` | `true` | not a parameter | Makes the field a parameter of the list route, such as `?featured=true`. Only a public `boolean` field of a collection takes it. |

When a field has `hidden: true`:

- `fields` cannot select the field.
- If the field belongs to a block, the blocks in the area come without it.
- The list route cannot sort by the field.

### Filterable field errors

The plugin refuses the config when it has:

- a filterable field that is not a boolean
- a filterable field that is hidden
- any filterable field of a block
