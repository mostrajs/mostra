import { listPublicFields } from "../../field/definition/list-public-fields"
import { DOCUMENT_STORE_COLUMNS } from "../constants/document-columns"
import type { RegistryField } from "../../field/types/field"

/**
 * Lists a collection's columns the store answers: the document's own, `metadata` when the model has it,
 * which the store answers whole, and the public fields.
 *
 * @param fields - The collection's fields.
 * @param hasMetadata - Whether the model has a `metadata` column.
 * @returns The column names.
 */
export const listStoreColumns = (
  fields: RegistryField[],
  hasMetadata: boolean
): string[] => [
  ...DOCUMENT_STORE_COLUMNS,
  ...(hasMetadata ? ["metadata"] : []),
  ...listPublicFields(fields),
]
