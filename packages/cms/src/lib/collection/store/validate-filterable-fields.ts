import type { StoreQueryInput } from "../types/store-query"
import type { RegistryField } from "../../field/types/field"
import { buildConfigError } from "../../config/build-config-error"
import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import { STORE_FILTER_KINDS } from "../constants/store-query"

/**
 * Checks the fields a store list filters by: a public field of the collection, a boolean, a date, a
 * relationship of either kind, a `select`, a `combobox` or a `text_list`. A block's field is never one,
 * as blocks are not filterable.
 *
 * @param blocks - The block types the collection's areas reach.
 * @param filterable - The collection's fields marked filterable.
 * @param path - Where the config sits, for error messages.
 * @throws At the first filterable field that belongs to a block, is hidden or is of another kind.
 */
export const validateFilterableFields = (
  blocks: StoreQueryInput["blocks"],
  filterable: RegistryField[],
  path: string
): void => {
  for (const block of Object.values(blocks)) {
    const field = block.fields.find(({ store }) => store?.filterable)

    if (field) {
      throw buildConfigError(
        `${formatContentTypePath("block", block.slug)}: field "${field.name}" is filterable, and a block's field never is`
      )
    }
  }

  for (const field of filterable) {
    if (field.store?.hidden) {
      throw buildConfigError(
        `${path}: field "${field.name}" is filterable and hidden, and a hidden field cannot be filtered by`
      )
    }

    if (!STORE_FILTER_KINDS.includes(field.kind)) {
      throw buildConfigError(
        `${path}: field "${field.name}" is filterable, but only a boolean, date, relationship, select, combobox or text_list field can be filterable`
      )
    }
  }
}
