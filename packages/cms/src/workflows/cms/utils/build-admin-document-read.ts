import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"
import type { AdminDocumentRead } from "../types/admin-document"
import { buildAdminLatestVersion } from "./build-admin-latest-version"
import { hasUnpublishedChanges } from "./has-unpublished-changes"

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
 * Puts a document's row and its latest version side by side for the Admin. The row is what the store
 * serves; the version is what the editor edits, so the form takes its fields from the snapshot.
 *
 * @param row - The document's row, with its areas when the read holds them.
 * @param latestVersion - Its latest version, with its snapshot, if it has one.
 * @returns The row with its flag and without its area rows, and the latest version, `null` for a document
 * without versions.
 */
export const buildAdminDocumentRead = (
  row: DocumentRow,
  latestVersion?: CmsVersionRecord | null
): AdminDocumentRead => ({
  document: {
    ...omitAreaRows(row),
    mostra_has_unpublished_changes: hasUnpublishedChanges(row, latestVersion),
  },
  latest_version: buildAdminLatestVersion(latestVersion),
})
