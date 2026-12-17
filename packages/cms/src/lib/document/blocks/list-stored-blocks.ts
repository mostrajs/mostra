import type { RegistryBlock } from "../../block/types/block"
import type { RegistryCollection } from "../../collection/types/collection"
import type { Registry } from "../../registry/types/registry"
import type { PlacedBlock } from "../types/document-shape"
import { buildDocumentShape } from "./build-document-shape"
import { listDocumentBlocks } from "./list-document-blocks"

/**
 * Lists every block of a stored document at any depth, with its place, as the registry describes the
 * collection.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document as stored, with its areas under their names, or nothing for a new one.
 * @returns The blocks, a block before the blocks of its areas.
 */
export const listStoredBlocks = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown> | undefined
): PlacedBlock<RegistryBlock>[] => {
  const shape = buildDocumentShape(registry, collection)

  return listDocumentBlocks(shape, document ?? {})
}
