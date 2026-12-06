---
"@mostrajs/cms": patch
---

A combobox of products or product categories needs no Admin code: name the built-in hook `mostra:products` or `mostra:product-categories` in its config.

**Behaviour changes - read before upgrading**
- Names that start with `mostra:` belong to the plugin. `defineOptionsHook` and `defineFieldComponent` register no such name and say why in the browser's console. Medusa does not start when a config names a `mostra:` hook the plugin does not ship, or names one on a `relationship`. A hook or component of yours under such a name takes a name of your own.

**Features**
- **`mostra:products`** - lists the store's products by title and stores their ids, searched as the editor types and loaded a page at a time.
- **`mostra:product-categories`** - the same over product categories, by name.
- Both work with `multiple` and `max`, and show the stored records' labels in the form and in the document tables. To change what one shows, copy its file from the plugin's source and register it under a name of your own, as [Built-in hooks](https://github.com/mostrajs/mostra/blob/develop/packages/cms/docs/options/hooks.md#built-in-hooks) shows.
