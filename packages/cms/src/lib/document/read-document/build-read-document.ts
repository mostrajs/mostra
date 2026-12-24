import { mapMediaRecords } from "../media/map-media-records"
import { mapRelatedDocuments } from "../relations/map-related-documents"
import { parseDocumentRichText } from "../rich-text/parse-document-rich-text"
import type { DocumentRead } from "../types/document-read"

/**
 * Copies a document for a read: each media field gets its record in place of its value, and each `richtext`
 * value becomes its document. The blocks at any depth are copied the same way, and so is each related
 * document of a relation `read.relationPlacements` places, with its target's placement.
 *
 * @param document - The document, with its areas under their names: a row or a version's snapshot.
 * @param read - Where the collection's documents have media, rich text, blocks and related documents, and
 * the records found.
 * @returns The copy.
 */
export const buildReadDocument = (
  document: Record<string, unknown>,
  read: DocumentRead
): Record<string, unknown> => {
  const readDocument = {
    ...mapMediaRecords(parseDocumentRichText(document, read.placement), read),
  }

  for (const [relation, placement] of Object.entries(
    read.relationPlacements ?? {}
  )) {
    if (relation in readDocument) {
      readDocument[relation] = mapRelatedDocuments(
        readDocument[relation],
        (related) =>
          buildReadDocument(related, { placement, records: read.records })
      )
    }
  }

  return readDocument
}
