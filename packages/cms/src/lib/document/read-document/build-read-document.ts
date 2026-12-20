import { mapMediaRecords } from "../media/map-media-records"
import { mapRelatedDocuments } from "../relations/map-related-documents"
import { parseDocumentRichText } from "../rich-text/parse-document-rich-text"
import type { MediaRead } from "../types/media-read"

/**
 * Copies a document for a read: each media field gets its record in place of its value, and each `richtext`
 * value becomes its document. The blocks at any depth are copied the same way, and so is each related
 * document of a relation `media.relations` places, with its target's placement.
 *
 * @param document - The document, with its areas under their names: a row or a version's snapshot.
 * @param media - Where the collection's documents have media, rich text, blocks and related documents, and
 * the records found.
 * @returns The copy.
 */
export const buildReadDocument = (
  document: Record<string, unknown>,
  media: MediaRead
): Record<string, unknown> => {
  const readDocument = {
    ...mapMediaRecords(parseDocumentRichText(document, media.placement), media),
  }

  for (const [relation, placement] of Object.entries(media.relations ?? {})) {
    if (relation in readDocument) {
      readDocument[relation] = mapRelatedDocuments(
        readDocument[relation],
        (related) =>
          buildReadDocument(related, { placement, records: media.records })
      )
    }
  }

  return readDocument
}
