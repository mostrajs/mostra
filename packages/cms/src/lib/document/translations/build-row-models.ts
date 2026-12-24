import type { RegistryCollection } from "../../collection"
import { formatTranslationReference } from "../../model"
import type { Registry } from "../../registry"
import type { RowModel } from "../types/row-model"
import type { RowReference } from "../types/row-reference"
import { listDocumentModels } from "./list-document-models"

/**
 * Keys each row of a document by id to its model: the collection for the document, the block type for a
 * block. A row whose model the collection no longer reaches is left out.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param rowReferences - The document's rows.
 * @returns The model of each row, keyed by row id.
 */
export const buildRowModels = (
  registry: Registry,
  collection: RegistryCollection,
  rowReferences: RowReference[]
): Record<string, RowModel> => {
  const models = buildModelsByReference(registry, collection)

  return Object.fromEntries(
    rowReferences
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
const buildModelsByReference = (
  registry: Registry,
  collection: RegistryCollection
): Record<string, RowModel> =>
  Object.fromEntries(
    listDocumentModels(registry, collection).map((model) => [
      formatTranslationReference(model.key),
      model,
    ])
  )
