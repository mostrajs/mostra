import type { ReferenceFields } from "../../../lib/document"
import { formatTranslationReference } from "../../../lib/model"

/**
 * Marks as translatable only the fields Medusa's translation settings of their model list too. Medusa adds
 * no field marked `.translatable()` later to a model it already has settings for, and leaves out every
 * translation of a model turned off in **Settings > Translations**, so the Admin offers neither.
 *
 * @param modelKey - The model's key, which names its settings.
 * @param fields - The fields of a collection or a block type, each translatable when its column is.
 * @param settingsFields - The fields Medusa's translation settings list per model reference.
 * @returns A copy of the fields, each translatable when its column is and the settings list it.
 */
export const prepareTranslatableFields = <
  TField extends { name: string; translatable: boolean },
>(
  modelKey: string,
  fields: TField[],
  settingsFields: ReferenceFields
): TField[] => {
  const activeFields =
    settingsFields[formatTranslationReference(modelKey)] ?? []

  return fields.map((field) => ({
    ...field,
    translatable: field.translatable && activeFields.includes(field.name),
  }))
}
