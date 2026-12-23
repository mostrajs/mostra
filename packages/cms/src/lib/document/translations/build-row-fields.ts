import type { RegistryCollection } from "../../collection"
import type { RegistryField } from "../../field"
import type { Registry } from "../../registry"
import type { RowReference } from "../types/row-reference"
import { buildRowModels } from "./build-row-models"

/**
 * Keys each row of a document by id to the fields of its model: the collection's for the document, the
 * block type's for a block. A row whose model the collection no longer reaches is left out.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param rows - The document's rows.
 * @returns The fields of each row's model, keyed by row id.
 */
export const buildRowFields = (
  registry: Registry,
  collection: RegistryCollection,
  rows: RowReference[]
): Record<string, RegistryField[]> => {
  const models = buildRowModels(registry, collection, rows)

  return Object.fromEntries(
    Object.entries(models).map(([id, model]) => [id, model.fields])
  )
}
