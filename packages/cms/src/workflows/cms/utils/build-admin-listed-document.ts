import { isPublishedRow } from "../../../lib/document"
import type { AdminListedDocument } from "../types/admin-document"
import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"
import { hasUnpublishedChanges } from "./has-unpublished-changes"

/**
 * Finds the version of one document among the versions of a page.
 *
 * @param versions - The versions of the page's documents.
 * @param documentId - The document's id.
 * @returns The first version of the document, or `undefined` when it has none.
 */
const findDocumentVersion = (
  versions: CmsVersionRecord[],
  documentId: string
): CmsVersionRecord | undefined =>
  versions.find(({ document_id }) => document_id === documentId)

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
  const latestVersion = findDocumentVersion(latestVersions, document.id)
  const publishedVersion = findDocumentVersion(publishedVersions, document.id)
  const hasChanges = hasUnpublishedChanges(document, latestVersion)
  const publishedNumber = isPublishedRow(document)
    ? (publishedVersion?.version ?? null)
    : null

  return {
    ...document,
    mostra_has_unpublished_changes: hasChanges,
    mostra_published_version: publishedNumber,
  }
}
