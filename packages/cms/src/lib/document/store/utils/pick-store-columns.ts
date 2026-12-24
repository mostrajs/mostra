import { pickKeys } from "../../utils/pick-keys"
import { isEmptyMetadata } from "./is-empty-metadata"

/**
 * Copies the given columns of a document as the store answers them: an empty `metadata` is `null`.
 *
 * @param document - The document, or a related document.
 * @param columns - The columns to keep.
 * @returns The copy.
 */
export const pickStoreColumns = (
  document: Record<string, unknown>,
  columns: string[]
): Record<string, unknown> => {
  const pickedColumns = pickKeys(document, columns)

  if ("metadata" in pickedColumns && isEmptyMetadata(pickedColumns.metadata)) {
    pickedColumns.metadata = null
  }

  return pickedColumns
}
