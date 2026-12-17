import type { RegistryCollection } from "../../collection/types/collection"
import type { DocumentSubmission } from "../types/document-write"
import { prepareStoredValues } from "./prepare-stored-values"

/**
 * Builds the document's own row: a new one with its authorship, or an edit with its editor, when the
 * submission names one.
 *
 * @param collection - The document's collection.
 * @param documentId - The document's id.
 * @param stored - The document as read before the save, or nothing for a new one.
 * @param submitted - What the save submits.
 * @returns The row.
 */
export const prepareDocumentRow = (
  collection: RegistryCollection,
  documentId: string,
  stored: Record<string, unknown> | undefined,
  submitted: DocumentSubmission
): Record<string, unknown> => {
  const { mostra_created_by, mostra_updated_by } = submitted
  const values = prepareStoredValues(collection.fields, submitted.values)
  const row: Record<string, unknown> = { id: documentId, ...values }

  if (!stored) {
    return { ...row, mostra_created_by, mostra_updated_by }
  }

  if (mostra_updated_by !== undefined) {
    row.mostra_updated_by = mostra_updated_by
  }

  return row
}
