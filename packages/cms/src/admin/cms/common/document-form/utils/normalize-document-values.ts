import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import { mapDocumentBlocks } from "../../../../../lib/document/admin-shared"
import { normalizeOwnValues } from "./normalize-own-values"

/**
 * Turns every emptied input of a form into `null`, the document's and its blocks' at any depth. An area stays
 * a list, an empty one included.
 *
 * @param collection - The document's collection.
 * @param document - The form's values.
 * @returns The values to send.
 */
export const normalizeDocumentValues = (
  collection: ClientCollection,
  document: Record<string, unknown>
): Record<string, unknown> => {
  const mappedDocument = mapDocumentBlocks(
    collection,
    document,
    (block, { type }) => normalizeOwnValues(block, type?.areas ?? [])
  )

  return normalizeOwnValues(mappedDocument, collection.areas)
}
