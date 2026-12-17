import type { StoreQueryInput } from "../types/store-query"
import type { RegistryField } from "../../field/types/field"
import { buildConfigError } from "../../config/build-config-error"
import { formatContentTypePath } from "../../config/utils/format-content-type-path"

/**
 * Checks the fields a store list filters by: a public boolean of the collection - a block's field is
 * never one, as blocks are not filterable.
 *
 * @param blocks - The block types the collection's areas reach.
 * @param filterable - The collection's fields marked filterable.
 * @param path - Where the config sits, for error messages.
 * @throws At the first filterable field that belongs to a block, is hidden or is not a boolean.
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

    if (field.kind !== "boolean") {
      throw buildConfigError(
        `${path}: field "${field.name}" is filterable, but only a boolean field can be filterable`
      )
    }
  }
}
