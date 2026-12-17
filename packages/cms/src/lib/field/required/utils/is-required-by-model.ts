import type { FieldConfig } from "../../../config/types/field"
import type { ModelColumn } from "../../../model/types/model-description"

/**
 * Tells whether a column needs a value that nothing but the document gives: it is not nullable and has
 * no default. The default of a column the config lists is its field's `defaultValue`, and `false` for a
 * switch, as the model's own never reaches it. The default of any other column is the model's.
 *
 * @param column - The column.
 * @param field - The config of the column's field, or nothing for a column the config does not list.
 * @returns Whether a document cannot be created without the value.
 */
export const isRequiredByModel = (
  column: ModelColumn,
  field?: FieldConfig
): boolean => {
  if (column.nullable) {
    return false
  }

  if (!field) {
    return !column.hasDefault
  }

  return (
    field.type !== "boolean" &&
    !("defaultValue" in field && field.defaultValue !== undefined)
  )
}
