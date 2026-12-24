import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import { listRowReferences } from "./list-row-references"

/**
 * Lists the rows of a document that a write of its base values removed: its blocks at any depth it had
 * before the write and no longer has after it. A removed block takes the blocks under it with it, which
 * the write's delete calls do not name, so the rows are compared.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param before - The stored document with its blocks, before the write.
 * @param after - The document as read after the write.
 * @returns The ids of the removed rows.
 */
export const listRemovedRowIds = (
  registry: Registry,
  collection: RegistryCollection,
  before: Record<string, unknown>,
  after: Record<string, unknown>
): string[] => {
  const kept = new Set(listDocumentRowIds(registry, collection, after))

  return listDocumentRowIds(registry, collection, before).filter(
    (id) => !kept.has(id)
  )
}

/**
 * Lists the ids of a document's rows, the document's own first.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document with its blocks.
 * @returns The ids.
 */
const listDocumentRowIds = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): string[] =>
  listRowReferences(registry, collection, document).map(({ id }) => id)
