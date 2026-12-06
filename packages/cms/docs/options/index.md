# Select and combobox

This page covers the `select` and `combobox` fields and where their options come from. [Fields](../fields.md) covers the config every field shares.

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

| Type       | Column                                       | Options                         | In the Admin                                                                                                                        |
| ---------- | -------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `select`   | text or enum                                 | a list in the config            | a dropdown, for a few options                                                                                                       |
| `combobox` | text or enum, or array with `multiple: true` | a list in the config, or a hook | a list the editor searches while typing, loaded a page at a time. With `multiple`, the values show as chips, at most `max` of them. |

## Where the options come from

| Source | In the config | Field | For |
|---|---|---|---|
| A list | `options: [{ value, label }]` | `select`, `combobox` | a fixed set, such as positions or sizes |
| A built-in hook | `options: { hook: "mostra:products" }` | `combobox` | the store's products or product categories, with no Admin code of your own: [Built-in hooks](./hooks.md) |
| A hook of yours | `options: { hook: "<name>" }` | `combobox` | any other source, such as Medusa's API or your own routes: [Options from a hook](./hooks.md#options-from-a-hook) |
