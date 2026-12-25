import { type FieldConfig, FieldType } from "../../../config"
import type { ModelColumn } from "../../../model"

/**
 * Tells whether a column needs a value that nothing but the document gives: it is not nullable and has
 * no default. The default of a column the config lists is its field's `defaultValue`, and `false` for a
 * switch, as the model's own never reaches it. The default of any other column is the model's.
 *
 * @param column - The column.
 * @param fieldConfig - The config of the column's field, or nothing for a column the config does not list.
 * @returns Whether a document cannot be created without the value.
 */
export const isRequiredByModel = (
  column: ModelColumn,
  fieldConfig?: FieldConfig
): boolean => {
  if (column.nullable) {
    return false
  }

  if (!fieldConfig) {
    return !column.hasDefault
  }

  return (
    fieldConfig.type !== FieldType.BOOLEAN &&
    !("defaultValue" in fieldConfig && fieldConfig.defaultValue !== undefined)
  )
}
