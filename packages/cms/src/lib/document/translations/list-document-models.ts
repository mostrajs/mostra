import { listReachableBlocks } from "../../block"
import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import type { RowModel } from "../types/row-model"

/**
 * Lists the models whose rows a collection's documents have: the collection, then every block type its
 * areas reach, at any depth.
 *
 * @param registry - The resolved registry.
 * @param collection - The collection.
 * @returns The models.
 */
export const listDocumentModels = (
  registry: Registry,
  collection: RegistryCollection
): RowModel[] => [
  collection,
  ...listReachableBlocks(collection.areas, registry.blocks),
]
