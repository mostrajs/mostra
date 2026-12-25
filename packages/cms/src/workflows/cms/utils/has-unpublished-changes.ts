import { isPublishedRow } from "../../../lib/document"
import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "./is-draft-version"

/**
 * Tells whether a document's latest version is a draft its published row does not show yet.
 *
 * @param row - The document's row.
 * @param latestVersion - Its latest version, if it has one.
 * @returns Whether the document is published with changes.
 */
export const hasUnpublishedChanges = (
  row: Pick<DocumentRow, "mostra_status">,
  latestVersion?: Pick<CmsVersionRecord, "status"> | null
): boolean => isPublishedRow(row) && isDraftVersion(latestVersion)
