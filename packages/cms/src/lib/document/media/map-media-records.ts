import { mapDocumentBlocks } from "../admin-shared/blocks/map-document-blocks"
import type { DocumentRead } from "../types/document-read"
import { mapFieldRecords } from "./utils/map-field-records"

/**
 * Puts each media field's record in place of its value, in a copy of the document and its blocks at any
 * depth. A field of one file gets its record, or `null` when none was found. A field of several files gets
 * their records in the stored order, without the ones not found. A field with `null` or nothing stays as it
 * is.
 *
 * @param document - The document, with its areas under their names.
 * @param media - Where the documents have media, and the records found.
 * @returns The document with the records.
 */
export const mapMediaRecords = (
  document: Record<string, unknown>,
  { placement, records }: DocumentRead
): Record<string, unknown> =>
  mapDocumentBlocks(
    placement,
    mapFieldRecords(document, placement.mediaFields, records),
    (block, { type }) =>
      mapFieldRecords(block, type?.mediaFields ?? [], records)
  )
