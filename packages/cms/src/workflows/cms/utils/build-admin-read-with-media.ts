import {
  buildReadDocument,
  mapDocumentBlocks,
  type DocumentRead,
  type ReadPlacement,
} from "../../../lib/document"
import type { AdminDocument, AdminDocumentRead } from "../types/admin-document"

/**
 * Leaves out of each block of a document, at any depth, what only a save needs: its `mostra_rank` and
 * `mostra_area_id`, as the Admin reads a block's position from its place in its area.
 *
 * @param document - The document, with its areas under their names.
 * @param placement - Where the document holds its blocks.
 * @returns The copy.
 */
const omitBlockPlaces = (
  document: Record<string, unknown>,
  placement: ReadPlacement
): Record<string, unknown> =>
  mapDocumentBlocks(
    placement,
    document,
    ({ mostra_rank: _rank, mostra_area_id: _areaId, ...block }) => block
  )

/**
 * Builds what the Admin reads, once the media are read: the row without each block's `mostra_rank` and
 * `mostra_area_id`, at any depth, and, in the row and in the latest version's snapshot, which the form edits,
 * the media records in place of their values and each `richtext` value as its document. The media read
 * carries where the document holds its blocks and those fields, which the read before it did not know.
 *
 * @param read - The document's row and latest version.
 * @param mediaRead - Where the documents hold media, rich text and blocks, and the records
 * `list-cms-document-media` found.
 * @returns The read the Admin is answered.
 */
export const buildAdminReadWithMedia = (
  read: AdminDocumentRead,
  mediaRead: DocumentRead
): AdminDocumentRead => ({
  document: buildReadDocument(
    omitBlockPlaces(read.document, mediaRead.placement),
    mediaRead
  ) as AdminDocument,
  latest_version: read.latest_version && {
    ...read.latest_version,
    snapshot:
      read.latest_version.snapshot &&
      buildReadDocument(read.latest_version.snapshot, mediaRead),
  },
})
