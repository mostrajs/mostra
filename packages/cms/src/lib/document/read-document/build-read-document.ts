import { mapMediaRecords } from "../media/map-media-records"
import { parseDocumentRichText } from "../rich-text/parse-document-rich-text"
import type { MediaRead } from "../types/media-read"

/**
 * Copies a document for a read: each media field gets its record in place of its value, and each `richtext`
 * value becomes its document. The blocks at any depth are copied the same way.
 *
 * @param document - The document, with its areas under their names: a row or a version's snapshot.
 * @param media - Where the collection's documents have media, rich text and blocks, and the records found.
 * @returns The copy.
 */
export const buildReadDocument = (
  document: Record<string, unknown>,
  media: MediaRead
): Record<string, unknown> =>
  mapMediaRecords(parseDocumentRichText(document, media.placement), media)
