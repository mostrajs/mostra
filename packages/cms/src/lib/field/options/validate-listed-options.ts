import { buildConfigError, type FieldOption } from "../../config"
import type { ModelColumn } from "../../model"
import type { OptionsFieldConfig } from "../types/field-config"

/**
 * Checks the options a field's config lists. There is at least one, each value is there once, and none is
 * empty, as that is a field without one. On an enum column they are only values the enum holds.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config, with its options listed.
 * @param name - The field's name.
 * @param path - Where the config sits, for error messages.
 * @throws At the first option that does not fit.
 */
export const validateListedOptions = (
  column: ModelColumn,
  fieldConfig: OptionsFieldConfig & { options: FieldOption[] },
  name: string,
  path: string
): void => {
  const fieldPlace = `${fieldConfig.type} "${name}"`
  const optionValues = (fieldConfig.options ?? []).map(({ value }) => value)

  if (!optionValues.length) {
    throw buildConfigError(`${path}: ${fieldPlace} needs options`)
  }

  if (optionValues.some((value) => !value)) {
    throw buildConfigError(
      `${path}: ${fieldPlace} has an option with an empty value; admin.clearable lets the editor empty the field`
    )
  }

  if (new Set(optionValues).size !== optionValues.length) {
    throw buildConfigError(`${path}: ${fieldPlace} repeats an option`)
  }

  const refusedValue = optionValues.find(
    (value) => !(column.choices ?? [value]).includes(value)
  )

  if (refusedValue !== undefined) {
    throw buildConfigError(
      `${path}: ${fieldPlace} offers "${refusedValue}", which its column does not allow`
    )
  }
}
