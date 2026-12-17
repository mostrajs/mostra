import type { StoreQueryInput } from "../types/store-query"
import type { RegistryField } from "../../field/types/field"
import { validateFilterableFields } from "./validate-filterable-fields"

/**
 * Lists a collection's fields a store list filters by, and checks that each may be one: a public
 * boolean of the collection - a block's field is never one, as blocks are not filterable.
 *
 * @param input - The collection's fields and the block types its areas reach.
 * @param path - Where the config sits, for error messages.
 * @returns The filterable fields.
 * @throws At the first filterable field that is hidden or not a boolean, or that belongs to a block.
 */
export const prepareFilterableFields = (
  input: Pick<StoreQueryInput, "fields" | "blocks">,
  path: string
): RegistryField[] => {
  const filterable = input.fields.filter(({ store }) => store?.filterable)

  validateFilterableFields(input.blocks, filterable, path)

  return filterable
}
