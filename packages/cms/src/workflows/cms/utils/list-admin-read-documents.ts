import type { AdminDocumentRead } from "../types/admin-document"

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
