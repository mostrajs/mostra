# Select and combobox

This page covers the `select` and `combobox` fields and the hooks that load their options in the Admin. [Fields](./fields.md) covers the config every field shares.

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

## Built-in hooks

The plugin ships two hooks, so a field of products or product categories needs no Admin code of your own:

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

To change what a built-in hook lists or shows, copy its file from [the plugin's source](https://github.com/mostrajs/mostra/tree/develop/packages/cms/src/admin/extensions/options-hooks), change it, and register it under a name of your own, as the next section shows. Each file imports from the plugin only `@mostrajs/cms/admin-extensions`, and its SDK client is the one your Admin already has.

## Options from a hook

The config reaches the Admin as JSON, so it cannot hold a function. `options: { hook: "products" }` names a React hook that you register in your own Admin code. For products and product categories, the [built-in hooks](#built-in-hooks) do this already. The steps below show how such a hook is written, so that you can write one for any other source.

The hook fetches the options in the browser, from any source: Medusa's API, your own routes, or a constant. The plugin adds no route for options.

1. Register the hook in a file of your own:

   ```ts
   // src/admin/cms/cms-extensions.ts
   import { defineOptionsHook } from "@mostrajs/cms/admin-extensions"
   import { useProductOptions } from "./use-product-options"

   defineOptionsHook("products", useProductOptions)
   ```

2. Import that file from `src/admin/cell-renderers.tsx`. Medusa runs this file when the Admin starts, before anything renders, so the hook is registered by the time a form opens. Medusa sets the file name, so use exactly this name, with the `.tsx` extension:

   ```tsx
   // src/admin/cell-renderers.tsx
   import "./cms/cms-extensions"
   ```

3. Write the hook. It gets the stored value and returns the options together with the state of the fetch. `useComboboxData` from the Medusa dashboard returns exactly that, and adds search, pages, and the label of the stored value:

   ```ts
   // src/admin/cms/use-product-options.ts
   import type { OptionsHookInput } from "@mostrajs/cms/admin-extensions"
   import { useComboboxData } from "@medusajs/dashboard/hooks"
   import { sdk } from "../lib/client"

   export const useProductOptions = ({ value }: OptionsHookInput) =>
     useComboboxData({
       queryKey: ["cms-options", "products"],
       queryFn: (params) =>
         sdk.admin.product.list({ ...params, fields: "id,title" }),
       getOptions: (data) =>
         data.products.map((product) => ({
           value: product.id,
           label: product.title,
         })),
       defaultValue: value ?? undefined,
     })
   ```

## Hook contract

If your hook does not use `useComboboxData`, it returns this shape. `@mostrajs/cms/admin-extensions` exports the type as `OptionsHook`:

```ts
type OptionsHook = (input: {
  // a text for a field of one value, a list with `multiple`, `null` when empty
  value: string | string[] | null
}) => {
  options: { value: string; label: string }[]
  isPending: boolean
  isError: boolean
  // with search
  searchValue?: string
  onSearchValueChange?: (value: string) => void
  // with pages
  fetchNextPage?: () => void
  isFetchingNextPage?: boolean
}
```

## Storing another key

Your hook decides which value is stored. To store a handle instead of an id, register a second hook under another name, such as `product-handles`, that maps `value: product.handle`.

Pass `defaultValueKey: "handle"` to `useComboboxData` so that it finds the stored product by its handle. The params type of `useComboboxData` knows only `id`, so pass a params type that includes `handle`:

```ts
// src/admin/cms/use-product-handle-options.ts
import type { HttpTypes } from "@medusajs/framework/types"
import type { OptionsHookInput } from "@mostrajs/cms/admin-extensions"
import { useComboboxData } from "@medusajs/dashboard/hooks"
import { sdk } from "../lib/client"

export const useProductHandleOptions = ({ value }: OptionsHookInput) =>
  useComboboxData<
    HttpTypes.AdminProductListResponse,
    { handle?: string; q?: string; offset?: number; limit?: number }
  >({
    queryKey: ["cms-options", "product-handles"],
    queryFn: (params) =>
      sdk.admin.product.list({ ...params, fields: "id,title,handle" }),
    getOptions: (data) =>
      data.products.map((product) => ({
        value: product.handle,
        label: product.title,
      })),
    defaultValueKey: "handle",
    defaultValue: value ?? undefined,
  })

// src/admin/cms/cms-extensions.ts
// ...
defineOptionsHook("product-handles", useProductHandleOptions)
```

If you need several such hooks, a small factory of your own keeps them short. It takes the fields to fetch and a function that turns a record into an option.

## Server checks

The server does not see where the hook gets its options. It checks only that the value is a text, or a list of texts no longer than `max`. It does not check that the product exists. For a `mostra:` name, Medusa checks at start that the plugin ships the hook.

The Store API returns the stored ids. Your storefront fetches the records itself, in the stored order.

## Option errors

- **A hook name that no one registered** disables the field and shows `Options unavailable: no hook named "<name>" is registered`.
- **A hook that reports `isError` or throws** disables the field and shows `Could not load the options`.
- **A stored value that the options lack**, such as a deleted product, shows as its raw value, and the editor can remove it.

In the first two cases, the field still shows its value, and the rest of the form still saves.
