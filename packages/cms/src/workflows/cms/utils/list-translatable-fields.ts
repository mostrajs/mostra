import { listReachableBlocks, type RegistryBlock } from "../../../lib/block"
import type { RegistryCollection } from "../../../lib/collection"
import { formatTranslationReference } from "../../../lib/model"
import type { Registry } from "../../../lib/registry"
import { prepareTranslatableFields } from "./prepare-translatable-fields"

/**
 * Lists the fields an editor may translate in a collection's documents, per model: the collection's own
 * and those of every block type its areas reach. A field is translatable when its column is and Medusa's
 * translation settings of its model list it.
 *
 * @param registry - The resolved registry.
 * @param collection - The collection.
 * @param settings - The fields Medusa's translation settings list per model reference.
 * @returns The names of the translatable fields per model reference, empty for a model with none.
 */
export const listTranslatableFields = (
  registry: Registry,
  collection: RegistryCollection,
  settings: Record<string, string[]>
): Record<string, string[]> => {
  const models = [
    collection,
    ...listReachableBlocks(collection.areas, registry.blocks),
  ]

  return Object.fromEntries(
    models.map((model) => listModelFields(model, settings))
  )
}

/**
 * Lists the translatable fields of one model.
 *
 * @param model - The collection or the block type.
 * @param settings - The fields Medusa's translation settings list per model reference.
 * @returns The model's reference and the names of its translatable fields.
 */
const listModelFields = (
  model: RegistryCollection | RegistryBlock,
  settings: Record<string, string[]>
): [string, string[]] => {
  const reference = formatTranslationReference(model.key)
  const names = prepareTranslatableFields(model.fields, settings[reference])
    .filter(({ translatable }) => translatable)
    .map(({ name }) => name)

  return [reference, names]
}
