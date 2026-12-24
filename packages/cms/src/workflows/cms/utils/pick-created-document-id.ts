import type { DocumentWrite } from "../../../lib/document"

/**
 * Picks the id of the document a create writes: its first row, as a write creates parents first.
 *
 * @param write - The calls of a create.
 * @returns The id `prepare-cms-write` generated for the document.
 */
export const pickCreatedDocumentId = (write: DocumentWrite): string =>
  write.create[0].rows[0].id as string
