# Built-in hooks

This page covers the options hooks the plugin ships, which give a combobox the store's products or product categories with no Admin code of your own. [Select and combobox](./options.md) covers the combobox itself, and how to write a hook for any other source.

The plugin ships two hooks:

| Hook | Lists | Shows | Stores |
|---|---|---|---|
| `mostra:products` | the store's products | the title | the id |
| `mostra:product-categories` | the store's product categories | the name | the id |

```ts
// src/cms/config.ts, in a collection's or a block's fields
product_ids: {
  type: "combobox",
  label: "Products",
  multiple: true,
  max: 3,
  options: { hook: "mostra:products" },
},
```

Both search as the editor types and load the next page as the list scrolls. With `multiple`, the field holds several ids on an array column, as any combobox does. The Store API returns the stored ids, and your storefront fetches the records itself.

Names that start with `mostra:` belong to the plugin:

- Medusa does not start when a config names a `mostra:` hook that the plugin does not ship, or names one on a `relationship`.
- `defineOptionsHook` and `defineFieldComponent` do not register a `mostra:` name. The browser's console says why.

To change what a built-in hook lists or shows, copy its file from [the plugin's source](https://github.com/mostrajs/mostra/tree/develop/packages/cms/src/admin/extensions/options-hooks), change it, and register it under a name of your own, as [Options from a hook](./options.md#options-from-a-hook) shows. Each file imports from the plugin only `@mostrajs/cms/admin-extensions`, and its SDK client is the one your Admin already has.
