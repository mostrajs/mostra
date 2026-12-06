import type { HttpTypes } from "@medusajs/framework/types"
import { useComboboxData } from "@medusajs/dashboard/hooks"
// In a host: `from "@mostrajs/cms/admin-extensions"`.
import type {
  OptionsHookInput,
  OptionsHookResult,
} from "../../../admin-extensions"
import { sdk } from "../../lib/client"

/**
 * The product category list filters the combobox sends: a page, a search, or the stored value. A field
 * of several values sends its ids as a list under `id`, which `useComboboxData` types as a text only
 * and the category list takes either way.
 */
type ProductCategoryOptionsParams = {
  id?: string
  q?: string
  offset?: number
  limit?: number
}

/**
 * Gives a combobox the store's product categories: searched as the editor types, a page at a time,
 * each shown by its name and stored by its id, with the name of the category already stored. The
 * plugin registers it as `mostra:product-categories`.
 *
 * @param input - What the CMS hands an options hook.
 * @param input.value - The stored id, a list of them for a field of several values, `null` when empty.
 * @returns The options and the state of fetching them, as `useComboboxData` returns them.
 */
export const useProductCategoryOptions = ({
  value,
}: OptionsHookInput): OptionsHookResult =>
  useComboboxData<
    HttpTypes.AdminProductCategoryListResponse,
    ProductCategoryOptionsParams
  >({
    queryKey: ["cms-options", "mostra:product-categories"],
    queryFn: (params) =>
      sdk.admin.productCategory.list({ ...params, fields: "id,name" }),
    getOptions: (data) =>
      data.product_categories.map((category) => ({
        value: category.id,
        label: category.name,
      })),
    defaultValue: value ?? undefined,
    defaultValueKey: "id",
  })
