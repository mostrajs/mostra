import type { RegistryCollection } from "../../collection/types/collection"
import { addFieldDefaults } from "../../field/default-value/add-field-defaults"
import type { Registry } from "../../registry/types/registry"
import { buildDocumentShape } from "../blocks/build-document-shape"
import { listDocumentBlocks } from "../blocks/list-document-blocks"
import { mapDocumentBlocks } from "../blocks/map-document-blocks"

/**
 * Adds to a submitted document the fields that a new document, and each new block at any depth, leaves
 * out. A stored document keeps what it leaves out as stored, and so does a stored block. A block is new
 * when the document stores none with its id and type, as `prepareDocumentWrite` decides it. A block of a
 * type its area does not allow stays as sent, for the check to refuse or keep.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The submitted document, with the areas it holds under their names.
 * @param stored - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns The document with the values added.
 */
export const addDefaultValues = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): Record<string, unknown> => {
  const shape = buildDocumentShape(registry, collection)
  const storedBlocks = stored ? listDocumentBlocks(shape, stored) : []
  const filled = mapDocumentBlocks(shape, document, (block, { area, type }) => {
    const isStored =
      block.id !== undefined &&
      storedBlocks.some(
        (placed) =>
          placed.block.id === block.id &&
          placed.block.mostra_block_type === block.mostra_block_type
      )

    return type && !isStored && area.blocks.includes(type.slug)
      ? addFieldDefaults(type.fields, block)
      : block
  })

  return stored ? filled : addFieldDefaults(collection.fields, filled)
}
