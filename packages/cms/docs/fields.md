# Fields

This page covers the field types and the config every field shares: required fields, default values, editor hints, and the Store API. Other pages cover the rest:

- Text, slugs, and links are in [Text and links](./text-and-links.md).
- Select and combobox fields are in [Select and combobox](./options/index.md).
- Relationships are in [Relationships](./relationships.md).
- Rules that span several fields are in [Validation](./validation.md).
- Inputs of your own are in [Field components](./field-components.md).
- Media fields and their providers are in [Media](./media/index.md).
- Rich text fields are in [Rich text](./rich-text/index.md).

## Field types

A field's `type` sets what the Admin shows and which column type the field needs in your model. It takes a member of the enum `FieldType`, exported from `@mostrajs/cms`. When it reads the config, the plugin checks the column of each field and refuses a field whose column has another type.

| `type` | Column | What the Admin shows |
|---|---|---|
| `FieldType.TEXT` | `model.text()` | a one-line input |
| `FieldType.TEXTAREA` | `model.text()` | a multi-line input |
| `FieldType.NUMBER` | `model.number()`, `model.float()` or `model.bigNumber()` | a number input |
| `FieldType.BOOLEAN` | `model.boolean()` | a switch |
| `FieldType.DATE` | `model.dateTime()` | a date input (schemas and the APIs get the value as ISO text) |
| `FieldType.SELECT` | `model.text()` or `model.enum([...])` | a dropdown of the options listed in the config (see [Select and combobox](./options/index.md)) |
| `FieldType.COMBOBOX` | `model.text()` or `model.enum([...])`, or `model.array()` with `multiple: true` | a searchable list of the options from the config or from a hook (see [Select and combobox](./options/index.md)) |
| `FieldType.TEXT_LIST` | `model.array()` | a list of texts, entered as chips |
| `FieldType.SLUG` | `model.text()` | an input that fills from the `from` field as the editor types. On an existing document, it stays locked until the editor unlocks it (see [Slugs](./text-and-links.md#slugs)). |
| `FieldType.MEDIA` | `model.text()` for one file, or `model.array()` with `multiple: true` for several | a picker of the files from the media provider (see [Media](./media/index.md)) |
| `FieldType.URL` | `model.text()` | a link input checked against a link policy (see [Safe text](./text-and-links.md#safe-text)) |
| `FieldType.RICHTEXT` | `model.text()`, not `.searchable()`, holding the document as JSON | a rich text editor (see [Rich text](./rich-text/index.md)) |
| `FieldType.RELATIONSHIP` | the foreign key of a `belongsTo`, such as `category_id` | a text input for the id, or the combobox of your hook (see [Relationships](./relationships.md)) |

A `textarea` is a text field shown on several lines. Everything this page says about text fields applies to it too.

## Field config

In the CMS config, the `fields` of a collection or a block make up its form:

```ts
// src/cms/config.ts, in a collection's or a block's fields, with FieldType from "@mostrajs/cms"
seo_title: {
  type: FieldType.TEXT,
  label: "SEO title",
  serverValidation: z
    .string()
    .max(70, "Use at most 70 characters")
    .nullish(),
  serverPublishValidation: z.string(),
  admin: { recommendedLength: 60, placeholderFrom: "title" },
},
```

Each key of a field belongs to one group. Where the key sits in the field config tells you where it takes effect:

| Group                             | Keys                                                                                                    | Where it works                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Data rules, at the top            | `type`, `label`, `options`, `from`, `multiple`, `max`, `stores`, `linkPolicy`, `features`, `relationTo`, `defaultValue` | The server enforces them on every save, and the Admin mirrors them for the editor.                                              |
| Server functions, named `server*` | `serverValidation` and `serverPublishValidation` (Zod schemas), `serverTransform` (for a slug)          | The server only. The Admin marks a field as required when the schemas require it, and shows their messages as the editor types. |
| Admin code, referenced by name    | `options: { hook }`, and a layout node `{ type: LayoutNodeType.COMPONENT }`                                          | Your own Admin code. The server checks only the type of the value.                                                              |
| Editor hints, under `admin`       | `description`, `recommendedLength`, `placeholderFrom`, `lockOnEdit`, `mimeTypes`, `clearable`           | The Admin only. Nothing here changes what the server accepts on a save.                                                         |
| Store API, under `store`          | `hidden`, `filterable`                                                                                  | How the field behaves in the Store API (see [Store config](#store-config)).                                 |

When the Admin must act on a rule, such as a limit it enforces in the input, make it a data rule (`max`). When a message is enough, make it a schema.

### Required fields

The schemas also decide whether a field must be filled:

- **`serverValidation`** runs every time a document is saved, drafts included.
- **`serverPublishValidation`** also runs, but only when a document is published. In a collection without drafts, every save publishes the document.

A save runs the schemas of the sections it changes, not of the whole document. So a required field in another section can stay empty. An example is a field you made required after the document was created. [Validation scopes](./validation.md#validation-scopes) explains the rule, and `validationScope: ValidationScopeMode.DOCUMENT` makes every save check the whole document.

A schema gets the value of the field after the plugin has checked it against the field type (a date arrives as ISO text). When the field is empty, the schema gets `null`, so a schema that refuses `null` makes the field required. In the example above:

- `z.string()` makes the SEO title required to publish.
- `.nullish()` lets a draft leave it empty.

A format rule without `.nullish()` makes the field required on every save. The Admin shows this by dropping `(Optional)` from the label.

A field with no schema may stay empty. If the column is not nullable, the field needs a value from the config, as [Required columns](./models.md#required-columns) explains.

When a schema refuses an empty value, the Admin and the server show `Required`. To show your own message, give it to the schema, as in `z.string({ error: "Add a title" })`.

Every kind of field takes the schemas. The base schema depends on the value the field holds:

| Field                                                       | Schema                |
| ----------------------------------------------------------- | --------------------- |
| a select, a date, or a combobox or media field of one value | `z.string()`          |
| a list                                                      | `z.array(z.string())` |
| a boolean                                                   | `z.boolean()`         |
| a number                                                    | `z.number()`          |

[Media](./media/index.md) covers the rest of a media field, including `stores` and the providers.

### Default values

`defaultValue` is the value a field gets in a new document:

```ts
// src/cms/config.ts, in a collection's or a block's fields, with FieldType from "@mostrajs/cms"
days: { type: FieldType.NUMBER, label: "Days", defaultValue: 3 },
visible: { type: FieldType.BOOLEAN, label: "Visible", defaultValue: true },
layout: {
  type: FieldType.SELECT,
  label: "Layout",
  options: [
    { value: "wide", label: "Wide" },
    { value: "narrow", label: "Narrow" },
  ],
  defaultValue: "wide",
},
```

| Field type | `defaultValue` |
|---|---|
| `text`, `textarea`, `url`, `select`, `combobox` | `string` |
| `number` | `number` |
| `boolean` | `boolean` |
| `date` | `string`, an ISO date and time with an offset, such as `"2026-01-31T10:00:00Z"` |
| `text_list`, `combobox` with `multiple: true` | `string[]` |
| `slug`, `media`, `relationship`, `richtext` | Takes none |

- **The server stores it** when a new document leaves the field out, whether the Admin, the Admin API, or a workflow creates the document. The same goes for a new block.
- **The form shows it** in a new document and in a new block, and the editor can change it or empty the field. An emptied field is stored as `null`, or refused with `Required` when its column is not nullable.
- **An edit never applies it.** A field that an edit leaves out stays as stored. When you change `defaultValue`, stored documents keep their values.
- **Without `defaultValue`**, a field that a new document leaves out is stored as `null`, or as `false` for a `boolean`.

> [!WARNING]
> A `.default()` in your data model does not reach a field that the config lists. If a model sets a default, repeat it as `defaultValue` in the config. Otherwise new documents store `null`, or the plugin [refuses the config](./models.md#required-column-errors) when the column is not nullable.

### Default value errors

The plugin refuses the config in these cases:

- A type that takes no default: `field "<name>" of type "<type>" takes no "defaultValue"`.
- A unique column: `field "<name>" is unique, so it takes no "defaultValue", as a second document could not be created with it`.
- An empty value, such as `""` or `[]`: `field "<name>" has an empty "defaultValue". Leave the key out for a field that starts empty`.
- A value that does not fit the field, such as an option the config does not list: `field "<name>" has a "defaultValue" that does not fit it: <reason>`.
- A value the field's own schema refuses: `field "<name>" has a "defaultValue" its "serverValidation" refuses: <message>`.

### Editor hints

The keys under a field's `admin` help the editor and change nothing a save accepts:

- **`admin.description`** (ConfigText, optional) - On every field type. A text under the field's label.
- **`admin.recommendedLength`** (number, optional) - On a `text` or `textarea` field. Shows a character counter under the input, which warns past this number. A save is never refused for it, so a hard limit belongs in `serverValidation`.
- **`admin.placeholderFrom`** (string, optional) - On a `text` or `textarea` field. Another `text` or `textarea` field of the same model, whose value the field shows as its placeholder while it is empty. The empty value is what a save stores.
- **`admin.lockOnEdit`** (boolean, optional) - On a `slug` field. See [Slugs](./text-and-links.md#slugs).
- **`admin.mimeTypes`** (string[], optional) - On a `media` field. See [Media](./media/index.md#file-types).
- **`admin.clearable`** (boolean, optional) - On a `select` or `combobox` field. See [Clearing a value](./options/index.md#clearing-a-value).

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

- **`hidden`** (true, optional) - Keeps the field out of every Store API answer. Without it, the field is public.
- **`filterable`** (true, optional) - Makes the field a parameter of the list route, such as `?featured=true`. A public field of a collection takes it, when it is a `boolean`, `date`, `relationship`, `select`, `combobox` or `text_list` field. Without it, the field is not a parameter.

When a field has `hidden: true`:

- `fields` cannot select the field.
- If the field belongs to a block, the blocks in the area come without it.
- The list route cannot sort by the field.

### Store filters

A filterable field filters the list route by its kind:

| Field | Parameter | Lists the documents that |
|---|---|---|
| `boolean` | `true` or `false` | have that value |
| `date` | one date or a list, or an object of operators | have that date, or one in the range the operators set |
| `relationship`, `select`, `combobox` | one value or a list | have one of the values |
| `text_list`, or a `combobox` with `multiple` | one value or a list | hold one of the values in their list |
| `relationship` on a `manyToMany` | one id or a list | are related to one of the documents |

For example, `?tag_ids=tag_1` lists the documents with that tag, and `?tag_ids[]=tag_1&tag_ids[]=tag_2` those with either tag. A comma does not split a value, so `?labels=salt,pepper` looks for the label `salt,pepper`.

[Filters](./store-api.md#filters) in the Store API shows how to send each kind, the operators of a date, and how to combine filters with `$and` and `$or`.

### Filterable field errors

The plugin refuses the config when it has:

- a filterable field of another type than `boolean`, `date`, `relationship`, `select`, `combobox` or `text_list`
- a filterable field that is hidden
- any filterable field of a block
