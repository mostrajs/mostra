import type { RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"
import { formatTranslationReference } from "../../model"
import type { Registry } from "../../registry"
import { listDocumentBlocks } from "../admin-shared/blocks/list-document-blocks"
import { buildDocumentShape } from "../blocks/build-document-shape"
import type { RowReference } from "../types/row-reference"

/**
 * Lists the rows of a stored document that a translation can name: the document, then each of its blocks at
 * any depth, in the document's order. A block whose type the registry no longer has is left out, as the
 * projection offers none of its fields.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The stored document, with its areas under their names.
 * @returns Each row's id and reference.
 */
export const listDocumentRows = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): RowReference[] => {
  const shape = buildDocumentShape(registry, collection)
  const blockRows = listDocumentBlocks(shape, document).flatMap(
    ({ block, type }) => (type ? [buildBlockRow(block, type)] : [])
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
const buildBlockRow = (
  block: Record<string, unknown>,
  type: RegistryBlock
): RowReference => ({
  id: block.id as string,
  reference: formatTranslationReference(type.key),
})
