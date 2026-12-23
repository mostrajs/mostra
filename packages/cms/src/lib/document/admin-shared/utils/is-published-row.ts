import { DocumentStatus } from "../../../collection/admin-shared"

/**
 * Tells whether a document's row is published, so the store serves it.
 *
 * @param row - The row, or `null` or `undefined` for a document not stored or not read yet.
 * @returns Whether its `mostra_status` is `published`.
 */
export const isPublishedRow = (
  row: { mostra_status?: DocumentStatus } | null | undefined
): boolean => row?.mostra_status === DocumentStatus.PUBLISHED
