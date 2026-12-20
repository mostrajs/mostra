import { listPublicFields } from "../../field/definition/list-public-fields"
import {
  DOCUMENT_AUTHORSHIP_COLUMNS,
  DOCUMENT_STORE_COLUMNS,
} from "../constants/document-columns"
import type { RegistryField } from "../../field/types/field"
import type { StoreColumns } from "../types/store-query"

/**
 * Lists a collection's columns the store answers. By default: the document's own, with its status and
 * publish date, `metadata` when the model has it, which the store answers whole, and the public fields.
 * When `fields` names them, the document's authorship too, the ids of the Admin users who created and last
 * updated it.
 *
 * @param fields - The collection's fields.
 * @param hasMetadata - Whether the model has a `metadata` column.
 * @returns The default and the allowed column names.
 */
export const listStoreColumns = (
  fields: RegistryField[],
  hasMetadata: boolean
): StoreColumns => {
  const metadata = hasMetadata ? ["metadata"] : []
  const defaults = [
    ...DOCUMENT_STORE_COLUMNS,
    ...metadata,
    ...listPublicFields(fields),
  ]

  return { defaults, allowed: [...defaults, ...DOCUMENT_AUTHORSHIP_COLUMNS] }
}
