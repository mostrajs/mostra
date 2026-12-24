import { buildConfigError, FieldType } from "../../config"
import type { ModelColumn } from "../../model"
import { isOptionsHookSource } from "../admin-shared/utils/is-options-hook-source"
import { validateListedOptions } from "./validate-listed-options"
import { validateOptionsHook } from "./validate-options-hook"
import type { OptionsFieldConfig } from "../types/field-config"

/**
 * Checks a select's or a combobox's options, and that a field of one value with `admin.clearable` has a
 * column that takes `null`. With `multiple` the key has no effect, so it is not checked. Only a combobox
 * takes its options from a hook: a select shows its few options in a dropdown, with no search and no
 * pages.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config.
 * @param name - The field's name.
 * @param path - Where the config sits, for error messages.
 * @throws At the first problem of its options, or at a field that cannot be emptied.
 */
export const validateFieldOptions = (
  column: ModelColumn,
  fieldConfig: OptionsFieldConfig,
  name: string,
  path: string
): void => {
  const { options } = fieldConfig
  const isMultiple =
    fieldConfig.type === FieldType.COMBOBOX && fieldConfig.multiple

  if (fieldConfig.admin?.clearable && !isMultiple && !column.nullable) {
    throw buildConfigError(
      `${path}: ${fieldConfig.type} "${name}" takes admin.clearable only on a nullable column`
    )
  }

  if (!isOptionsHookSource(options)) {
    validateListedOptions(column, { ...fieldConfig, options }, name, path)

    return
  }

  if (fieldConfig.type !== FieldType.COMBOBOX) {
    throw buildConfigError(
      `${path}: select "${name}" lists its options; options from a hook need type "combobox"`
    )
  }

  validateOptionsHook(column, options, { name, type: FieldType.COMBOBOX }, path)
}
