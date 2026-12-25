import { isPublishedRow } from "../../../lib/document"
import type { DocumentRow } from "../types/document"

/**
 * Lists the ids of the published documents among a page's. Only they have a draft waiting over their
 * content or a published version for the Admin's table to show.
 *
 * @param documents - The documents of the page.
 * @returns The ids of the published ones.
 */
export const listPublishedDocumentIds = (documents: DocumentRow[]): string[] =>
  documents.filter(isPublishedRow).map(({ id }) => id)
