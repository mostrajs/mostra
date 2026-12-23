import {
  buildReadDocument,
  mapDocumentBlocks,
  type ReadPlacement,
  type MediaRead,
} from "../../../lib/document"
import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"
import type {
  AdminDocument,
  AdminListedDocument,
  AdminDocumentRead,
  AdminLatestVersion,
} from "../types/admin-document"

/**
 * Tells whether a document's latest version is a draft its published row does not show yet.
 *
 * @param row - The document's row.
 * @param latest - Its latest version, if it has one.
 * @returns Whether the document is published with changes.
 */
export const hasUnpublishedChanges = (
  row: DocumentRow,
  latest?: Pick<CmsVersionRecord, "status"> | null
): boolean => row.mostra_status === "published" && latest?.status === "draft"

/**
 * Describes a document for the Admin's table: its row, whether a draft waits to be published, and the
 * number of the published version the store serves.
 *
 * Only a published document has a live version, so a draft - an unpublished one included - has none.
 *
 * @param document - The document's row.
 * @param latestVersions - The latest versions of the page's documents.
 * @param publishedVersions - The published versions of the page's documents, newest first, so the
 * first one found for a document is the one its row holds.
 * @returns The document as the table lists it.
 */
export const buildAdminListedDocument = (
  document: DocumentRow,
  latestVersions: CmsVersionRecord[],
  publishedVersions: CmsVersionRecord[]
): AdminListedDocument => {
  const latest = latestVersions.find(
    ({ document_id }) => document_id === document.id
  )
  const published = publishedVersions.find(
    ({ document_id }) => document_id === document.id
  )

  return {
    ...document,
    mostra_has_unpublished_changes: hasUnpublishedChanges(document, latest),
    mostra_published_version:
      document.mostra_status === "published"
        ? (published?.version ?? null)
        : null,
  }
}

/**
 * Leaves out of a document its area rows under `mostra_areas`, which only a save needs.
 *
 * @param row - The document as read.
 * @returns The document without them.
 */
const omitAreaRows = ({
  mostra_areas: _areas,
  ...document
}: DocumentRow): DocumentRow => document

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
 * Copies what the Admin reads of a stream's latest version, which a save or publish sends back as
 * `mostra_base_version`.
 *
 * @param latest - The latest version, with its snapshot, if the stream has one.
 * @returns The version, `null` without one.
 */
export const buildAdminLatestVersion = (
  latest?: CmsVersionRecord | null
): AdminLatestVersion | null =>
  latest
    ? {
        id: latest.id,
        version: latest.version,
        status: latest.status,
        change_type: latest.change_type,
        created_by: latest.created_by,
        created_at: latest.created_at,
        snapshot: latest.snapshot,
      }
    : null

/**
 * Puts a document's row and its latest version side by side for the Admin. The row is what the store
 * serves; the version is what the editor edits, so the form takes its fields from the snapshot.
 *
 * @param row - The document's row, with its areas when the read holds them.
 * @param latest - Its latest version, with its snapshot, if it has one.
 * @returns The row with its flag and without its area rows, and the latest version, `null` for a document
 * without versions.
 */
export const buildAdminDocumentRead = (
  row: DocumentRow,
  latest?: CmsVersionRecord | null
): AdminDocumentRead => ({
  document: {
    ...omitAreaRows(row),
    mostra_has_unpublished_changes: hasUnpublishedChanges(row, latest),
  },
  latest_version: buildAdminLatestVersion(latest),
})

/**
 * Finishes what the Admin reads, once the media are read: the row without each block's `mostra_rank` and
 * `mostra_area_id`, at any depth, and, in the row and in the latest version's snapshot, which the form edits,
 * the media records in place of their values and each `richtext` value as its document. The media read
 * carries where the document holds its blocks and those fields, which the read before it did not know.
 *
 * @param read - The document's row and latest version.
 * @param media - Where the documents hold media, rich text and blocks, and the records
 * `list-cms-document-media` found.
 * @returns The read the Admin is answered.
 */
export const completeAdminDocumentRead = (
  read: AdminDocumentRead,
  media: MediaRead
): AdminDocumentRead => ({
  document: buildReadDocument(
    omitBlockPlaces(read.document, media.placement),
    media
  ) as AdminDocument,
  latest_version: read.latest_version && {
    ...read.latest_version,
    snapshot:
      read.latest_version.snapshot &&
      buildReadDocument(read.latest_version.snapshot, media),
  },
})

/**
 * Lists the documents of a read whose media fields the Admin is shown: the row and the latest
 * version's snapshot.
 *
 * @param read - The document's row and latest version.
 * @returns The documents to read media for.
 */
export const listAdminReadDocuments = (
  read: AdminDocumentRead
): Record<string, unknown>[] =>
  read.latest_version?.snapshot
    ? [read.document, read.latest_version.snapshot]
    : [read.document]
