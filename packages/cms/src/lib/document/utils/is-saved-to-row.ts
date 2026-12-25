import type { DocumentStatus } from "../../collection"
import { isPublishedRow } from "../admin-shared/utils/is-published-row"

/**
 * Tells whether a save writes the document's row. It does in a collection without drafts, and with drafts
 * while the document is not published. A save of a published document with drafts writes a draft version
 * instead, and the row keeps what the store serves.
 *
 * @param drafts - Whether the collection keeps drafts.
 * @param row - The stored row, or `undefined` for a document not stored yet.
 * @returns Whether the save writes the row.
 */
export const isSavedToRow = (
  drafts: boolean,
  row: { mostra_status?: DocumentStatus } | undefined
): boolean => !drafts || !isPublishedRow(row)
