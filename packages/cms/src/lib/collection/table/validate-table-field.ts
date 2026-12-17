import type { CollectionConfig } from "../../config/types/collection"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks a field a table shows: a field of the collection, a scalar column of the model, and no
 * `richtext` field, whose document a cell cannot show as text.
 *
 * @param name - The field's name.
 * @param where - The config key naming it, for error messages.
 * @param columns - The model's scalar columns.
 * @param config - The collection's config, with its fields.
 * @param path - Where the config sits, for error messages.
 * @throws When the field cannot be shown.
 */
export const validateTableField = (
  name: string,
  where: string,
  columns: string[],
  config: CollectionConfig,
  path: string
): void => {
  const field = config.fields?.[name]

  if (!field) {
    throw buildConfigError(`${path}: ${where} "${name}" is not a field`)
  }

  if (!columns.includes(name)) {
    throw buildConfigError(`${path}: ${where} "${name}" is not a scalar column`)
  }

  if (field.type === "richtext") {
    throw buildConfigError(
      `${path}: ${where} "${name}" is a richtext field, whose document the table cannot show as text`
    )
  }
}
