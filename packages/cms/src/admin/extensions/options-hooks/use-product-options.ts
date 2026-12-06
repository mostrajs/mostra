import type { HttpTypes } from "@medusajs/framework/types"
import { useComboboxData } from "@medusajs/dashboard/hooks"
// In a host: `from "@mostrajs/cms/admin-extensions"`.
import type {
  OptionsHookInput,
  OptionsHookResult,
} from "../../../admin-extensions"
import { sdk } from "../../lib/client"

/**
 * The product list filters the combobox sends: a page, a search, or the stored value. A field of
 * several values sends its ids as a list under `id`, which `useComboboxData` types as a text only and
 * the product list takes either way.
 */
type ProductOptionsParams = {
  id?: string
  q?: string
  offset?: number
  limit?: number
}

/**
 * Gives a combobox the store's products: searched as the editor types, a page at a time, each shown by
 * its title and stored by its id, with the title of the product already stored. The plugin registers
 * it as `mostra:products`.
 *
 * @param input - What the CMS hands an options hook.
 * @param input.value - The stored id, a list of them for a field of several values, `null` when empty.
 * @returns The options and the state of fetching them, as `useComboboxData` returns them.
 */
export const useProductOptions = ({
  value,
}: OptionsHookInput): OptionsHookResult =>
  useComboboxData<HttpTypes.AdminProductListResponse, ProductOptionsParams>({
    queryKey: ["cms-options", "mostra:products"],
    queryFn: (params) =>
      sdk.admin.product.list({ ...params, fields: "id,title" }),
    getOptions: (data) =>
      data.products.map((product) => ({
        value: product.id,
        label: product.title,
      })),
    defaultValue: value ?? undefined,
    defaultValueKey: "id",
  })
