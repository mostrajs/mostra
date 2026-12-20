import type { StoreQueryInput } from "../admin-shared/types/store-query"
import type { RegistryField } from "../../field"
import { validateFilterableFields } from "./validate-filterable-fields"

/**
 * Lists a collection's fields a store list filters by, and checks that each may be one, through
 * `validateFilterableFields`.
 *
 * @param input - The collection's fields and the block types its areas reach.
 * @param path - Where the config sits, for error messages.
 * @returns The filterable fields.
 * @throws At the first filterable field that is hidden or of a kind no filter takes, or that belongs to
 * a block.
 */
export const prepareFilterableFields = (
  input: Pick<StoreQueryInput, "fields" | "blocks">,
  path: string
): RegistryField[] => {
  const filterable = input.fields.filter(({ store }) => store?.filterable)

  validateFilterableFields(input.blocks, filterable, path)

  return filterable
}
