import {
  type CollectionConfig,
  buildConfigError,
  FieldType,
} from "../../config"

/**
 * Checks a field a table shows: a field of the collection, a scalar column of the model, and no
 * `richtext` field, whose document a cell cannot show as text.
 *
 * @param name - The field's name.
 * @param where - The config key naming it, for error messages.
 * @param scalarColumns - The model's scalar columns.
 * @param config - The collection's config, with its fields.
 * @param place - Where the config sits, for error messages.
 * @throws When the field cannot be shown.
 */
export const validateTableField = (
  name: string,
  where: string,
  scalarColumns: string[],
  config: CollectionConfig,
  place: string
): void => {
  const fieldConfig = config.fields?.[name]

  if (!fieldConfig) {
    throw buildConfigError(`${place}: ${where} "${name}" is not a field`)
  }

  if (!scalarColumns.includes(name)) {
    throw buildConfigError(
      `${place}: ${where} "${name}" is not a scalar column`
    )
  }

  if (fieldConfig.type === FieldType.RICHTEXT) {
    throw buildConfigError(
      `${place}: ${where} "${name}" is a richtext field, whose document the table cannot show as text`
    )
  }
}
