import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import { listDocumentRows } from "./list-document-rows"

/**
 * Lists the rows of a document that a write removed: the document and its blocks at any depth it had
 * before the write and no longer has after it. A removed block takes the blocks under it with it, which
 * the write's delete calls do not name, so the rows are compared.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param before - The stored document with its blocks, before the write.
 * @param after - The document as read after the write, or `null` when the write deleted it.
 * @returns The ids of the removed rows.
 */
export const listRemovedRowIds = (
  registry: Registry,
  collection: RegistryCollection,
  before: Record<string, unknown>,
  after: Record<string, unknown> | null
): string[] => {
  const kept = new Set(
    after
      ? listDocumentRows(registry, collection, after).map(({ id }) => id)
      : []
  )

  return listDocumentRows(registry, collection, before)
    .map(({ id }) => id)
    .filter((id) => !kept.has(id))
}
