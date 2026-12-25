import type { RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"
import { formatTranslationReference } from "../../model"
import type { Registry } from "../../registry"
import { listStoredBlocks } from "../blocks/list-stored-blocks"
import type { RowReference } from "../types/row-reference"

/**
 * Lists the rows of a stored document that a translation can name: the document, then each of its blocks at
 * any depth, in the document's order. A stored document holds only blocks of the registry's types, as a
 * read reaches no other, so a block without a type is left out.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The stored document, with its areas under their names.
 * @returns Each row's id and reference.
 */
export const listRowReferences = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): RowReference[] => {
  const blockRows = listStoredBlocks(registry, collection, document).flatMap(
    ({ block, type }) => (type ? [buildBlockReference(block, type)] : [])
  )
  const documentRow = {
    id: document.id as string,
    reference: formatTranslationReference(collection.key),
  }

  return [documentRow, ...blockRows]
}

/**
 * Names a stored block as a translation does.
 *
 * @param block - The block.
 * @param type - Its type.
 * @returns Its id and reference.
 */
const buildBlockReference = (
  block: Record<string, unknown>,
  type: RegistryBlock
): RowReference => ({
  id: block.id as string,
  reference: formatTranslationReference(type.key),
})
