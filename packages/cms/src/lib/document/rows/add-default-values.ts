import { isAllowedInArea } from "../../area"
import type { RegistryCollection } from "../../collection"
import { buildValuesWithDefaults } from "../../field"
import type { Registry } from "../../registry"
import { buildDocumentShape } from "../blocks/build-document-shape"
import { listDocumentBlocks } from "../admin-shared/blocks/list-document-blocks"
import { mapDocumentBlocks } from "../admin-shared/blocks/map-document-blocks"
import { isStoredBlock } from "./utils/is-stored-block"

/**
 * Adds to a submitted document the fields that a new document, and each new block at any depth, leaves out. A
 * stored document keeps what it leaves out as stored, and so does a stored block. A block is new unless the
 * document stores it, as `isStoredBlock` decides. A block of a type its area does not allow stays as sent,
 * for the check to refuse or keep.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The submitted document, with its areas under their names.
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
    if (!type || !isAllowedInArea(area, type.slug)) {
      return block
    }

    const isStored = storedBlocks.some((placed) =>
      isStoredBlock(block, placed.block)
    )

    return isStored ? block : buildValuesWithDefaults(type.fields, block)
  })

  return stored ? filled : buildValuesWithDefaults(collection.fields, filled)
}
