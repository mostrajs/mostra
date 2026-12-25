import { formatWordList } from "../../../shared/message/format-word-list"
import { buildConfigError, type FieldConfig, FieldType } from "../../config"
import type { ModelColumn } from "../../model"
import { FIELD_TYPES } from "../constants/field-types"
import { TRANSLATABLE_FIELD_TYPES } from "../constants/translatable-field-types"
import { validateFieldOptions } from "../options/validate-field-options"
import { validateMediaField } from "./validate-media-field"
import { validateMultipleValues } from "./validate-multiple-values"
import { validateOptionsHook } from "../options/validate-options-hook"

/**
 * Checks that a config field fits its column: not one Medusa or the plugin manages, with a label, of a
 * type that may sit on its data type, without the `required` its schemas replaced; for a select, a
 * combobox or a media field, options and values the column can hold; for a relationship drawn by a
 * hook, the hook's name; for a `richtext` field, a column that is not searchable; and for a translatable
 * column, a field whose value is text a reader sees.
 *
 * @param column - The field's column.
 * @param name - The field's name.
 * @param fieldConfig - The field's config.
 * @param managedColumns - The columns the plugin and Medusa manage on this model.
 * @param path - Where the config sits, for error messages.
 * @throws When the field does not fit its column.
 */
export const validateFieldColumn = (
  column: ModelColumn,
  name: string,
  fieldConfig: FieldConfig,
  managedColumns: string[],
  path: string
): void => {
  if (managedColumns.includes(name)) {
    throw buildConfigError(
      `${path}: "${name}" is managed by the CMS, so it cannot be a field`
    )
  }

  if (!fieldConfig.label) {
    throw buildConfigError(`${path}: field "${name}" needs a label`)
  }

  const typeRule = FIELD_TYPES[fieldConfig.type]

  if (!typeRule) {
    throw buildConfigError(
      `${path}: field "${name}" has the type "${fieldConfig.type}", which is not a field type`
    )
  }

  if (!typeRule.dataTypes.includes(column.dataType)) {
    throw buildConfigError(
      `${path}: field "${name}" of type "${fieldConfig.type}" cannot sit on a ${column.dataType} column`
    )
  }

  // The types refuse it; a config written in JavaScript can still give it.
  if ("required" in fieldConfig) {
    throw buildConfigError(
      `${path}: field "${name}" takes no "required": its "serverValidation" or "serverPublishValidation" says whether it must be filled`
    )
  }

  if (
    fieldConfig.type === FieldType.SELECT ||
    fieldConfig.type === FieldType.COMBOBOX
  ) {
    validateFieldOptions(column, fieldConfig, name, path)
  }

  if (fieldConfig.type === FieldType.COMBOBOX) {
    validateMultipleValues(column, fieldConfig, name, path, {
      one: "value",
      several: "values",
      singleValueColumn: "a text or an enum column",
    })
  }

  if (fieldConfig.type === FieldType.MEDIA) {
    validateMediaField(column, fieldConfig, name, path)
  }

  if (
    fieldConfig.type === FieldType.RELATIONSHIP &&
    fieldConfig.options !== undefined
  ) {
    validateOptionsHook(
      column,
      fieldConfig.options,
      { name, type: FieldType.RELATIONSHIP },
      path
    )
  }

  if (fieldConfig.type === FieldType.RICHTEXT && column.searchable) {
    throw buildConfigError(
      `${path}: richtext "${name}" cannot sit on a searchable column, as a search would match the JSON of its document`
    )
  }

  if (
    column.translatable &&
    !TRANSLATABLE_FIELD_TYPES.includes(fieldConfig.type)
  ) {
    const translatableTypes = formatWordList(TRANSLATABLE_FIELD_TYPES, "or")

    throw buildConfigError(
      `${path}: field "${name}" of type "${fieldConfig.type}" cannot be stored in a translatable column. Only a ${translatableTypes} field can be translated`
    )
  }
}
