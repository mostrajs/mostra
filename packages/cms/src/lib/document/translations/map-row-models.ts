import { listReachableBlocks, type RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"
import { formatTranslationReference } from "../../model"
import type { Registry } from "../../registry"
import type { RowReference } from "../types/row-reference"

/** The model of a document's row: its collection's, or its block type's. */
export type RowModel = RegistryCollection | RegistryBlock

/**
 * Maps each row of a document to its model: the collection for the document, the block type for a block.
 * A row whose model the collection no longer reaches is left out.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param rows - The document's rows.
 * @returns The model of each row, keyed by row id.
 */
export const mapRowModels = (
  registry: Registry,
  collection: RegistryCollection,
  rows: RowReference[]
): Record<string, RowModel> => {
  const models = mapModelsByReference(registry, collection)

  return Object.fromEntries(
    rows
      .filter(({ reference }) => models[reference])
      .map(({ id, reference }) => [id, models[reference]])
  )
}

/**
 * Keys the collection and every block type it reaches by the reference Medusa gives its model.
 *
 * @param registry - The resolved registry.
 * @param collection - The collection.
 * @returns The models, keyed by reference.
 */
const mapModelsByReference = (
  registry: Registry,
  collection: RegistryCollection
): Record<string, RowModel> => {
  const models = [
    collection,
    ...listReachableBlocks(collection.areas, registry.blocks),
  ]

  return Object.fromEntries(
    models.map((model) => [formatTranslationReference(model.key), model])
  )
}
