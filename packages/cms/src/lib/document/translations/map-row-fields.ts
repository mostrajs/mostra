import { listReachableBlocks, type RegistryBlock } from "../../block"
import type { RegistryCollection } from "../../collection"
import type { RegistryField } from "../../field"
import { formatTranslationReference } from "../../model"
import type { Registry } from "../../registry"
import type { RowReference } from "../types/row-reference"

/**
 * Maps each row of a document to the fields of its model: the collection's for the document, the block
 * type's for a block. A row whose model the collection no longer reaches is left out.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param rows - The document's rows.
 * @returns The fields of each row's model, keyed by row id.
 */
export const mapRowFields = (
  registry: Registry,
  collection: RegistryCollection,
  rows: RowReference[]
): Record<string, RegistryField[]> => {
  const models = mapModelsByReference(registry, collection)

  return Object.fromEntries(
    rows
      .filter(({ reference }) => models[reference])
      .map(({ id, reference }) => [id, models[reference].fields])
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
): Record<string, RegistryCollection | RegistryBlock> => {
  const models = [
    collection,
    ...listReachableBlocks(collection.areas, registry.blocks),
  ]

  return Object.fromEntries(
    models.map((model) => [formatTranslationReference(model.key), model])
  )
}
