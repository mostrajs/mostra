import type { RegistryCollection } from "../../../lib/collection"
import {
  listDocumentModels,
  type ReferenceFields,
  type RowModel,
} from "../../../lib/document"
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
 * @param settingsFields - The fields Medusa's translation settings list per model reference.
 * @returns The names of the translatable fields per model reference, empty for a model with none.
 */
export const listTranslatableFields = (
  registry: Registry,
  collection: RegistryCollection,
  settingsFields: ReferenceFields
): ReferenceFields => {
  const models = listDocumentModels(registry, collection)

  return Object.fromEntries(
    models.map((model) => buildModelFieldsEntry(model, settingsFields))
  )
}

/**
 * Builds the entry of one model: its reference and its translatable fields.
 *
 * @param model - The collection or the block type.
 * @param settingsFields - The fields Medusa's translation settings list per model reference.
 * @returns The model's reference and the names of its translatable fields.
 */
const buildModelFieldsEntry = (
  model: RowModel,
  settingsFields: ReferenceFields
): [string, string[]] => {
  const reference = formatTranslationReference(model.key)
  const names = prepareTranslatableFields(
    model.key,
    model.fields,
    settingsFields
  )
    .filter(({ translatable }) => translatable)
    .map(({ name }) => name)

  return [reference, names]
}
