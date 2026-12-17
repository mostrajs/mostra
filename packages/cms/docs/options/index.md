# Select and combobox

This page covers the `select` and `combobox` fields, where their options come from, and the options a config lists. [Options hooks](./hooks.md) covers the options a hook gives, and [Fields](../fields.md) the config every field shares.

A `select` and a `combobox` let the editor pick a value from a list of options:

```ts
// src/cms/config.ts, in a collection's or a block's fields
image_position: {
  type: "select",
  label: "Image position",
  options: [
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
  ],
},
product_ids: {
  type: "combobox",
  label: "Products",
  multiple: true,
  max: 3,
  options: { hook: "mostra:products" },
},
```

| Type | Column | In the Admin |
|---|---|---|
| `select` | text or enum | a dropdown, for a few options |
| `combobox` | text or enum, or array with `multiple: true` | a list the editor searches while typing. With `multiple`, the values show as chips, at most `max` of them. |

## Where the options come from

| Source | In the config | Field | For |
|---|---|---|---|
| A list | `options: [{ value, label }]` | `select`, `combobox` | a fixed set, such as positions or sizes |
| A built-in hook | `options: { hook: "mostra:products" }` | `combobox` | the store's products or product categories, with no Admin code of your own: [Built-in hooks](./hooks.md#built-in-hooks) |
| A hook of yours | `options: { hook: "<name>" }` | `combobox` | any other source, such as Medusa's API or your own routes: [Writing a hook](./hooks.md#writing-a-hook) |

A combobox searches a listed set itself. A hook can load its options a page at a time as the list scrolls.

A listed option's `label` can be a translated text, as [Translatable texts](../translations.md#translatable-texts) shows.

An enum column states its values, so only a listed set fits it. A field with a hook sits on a text column, or on an array column with `multiple`.

## Server checks

On every save, the server accepts only the values the config lists. With `multiple`, it accepts at most `max` of them, and refuses more with `Choose at most <max> options`.

[Server checks](./hooks.md#server-checks) in Options hooks covers the values of a hook.

## Option errors

The plugin [refuses the config](../getting-started.md#config-errors) when a field's options break any of these rules:

- A field with an empty list: `<type> "<name>" needs options`.
- A value listed twice: `<type> "<name>" repeats an option`.
- A value that the enum column does not hold: `<type> "<name>" offers "<value>", which its column does not allow`.
- A combobox with `multiple` on a column that is not an array, or one without it on an array column: `combobox "<name>" holds several values only on an array column, with multiple: true, and one value on a text or an enum column`.
- A `max` without `multiple`, or one that is not a positive whole number: `combobox "<name>" takes max as a positive whole number, only with multiple: true`.

A stored value that the list no longer has, such as after you remove an option from the config, shows in a combobox as `Unknown value: <value>`. The server accepts only listed values, so the document saves once the editor removes or replaces that value.
