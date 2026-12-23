/**
 * Marks as translatable only the fields Medusa's translation settings of their model list too. Medusa adds
 * no field marked `.translatable()` later to a model it already has settings for, and leaves out every
 * translation of a model turned off in **Settings → Translations**, so the Admin offers neither.
 *
 * @param fields - The fields of a collection or a block type, each translatable when its column is.
 * @param activeFields - The fields the settings of the model list, none when it has no settings or is off.
 * @returns A copy of the fields, each translatable when its column is and the settings list it.
 */
export const prepareTranslatableFields = <
  TField extends { name: string; translatable: boolean },
>(
  fields: TField[],
  activeFields: string[] | undefined
): TField[] =>
  fields.map((field) => ({
    ...field,
    translatable:
      field.translatable && (activeFields ?? []).includes(field.name),
  }))
