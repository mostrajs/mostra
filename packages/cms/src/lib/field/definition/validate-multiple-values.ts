import { buildConfigError, isPositiveWholeNumber } from "../../config"
import type { ModelColumn } from "../../model"
import type { MultipleValuesFieldConfig } from "../types/field-config"

/** What a field holding one value or several holds, as its messages name it. */
type HeldValueWords = {
  one: string
  several: string
  /** The columns one value sits on. */
  singleValueColumn: string
}

/**
 * Checks a field that holds one value or several: one on its single-value column, several only on an
 * array column with `multiple`, and `max` a positive whole number, only with `multiple`.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config.
 * @param name - The field's name.
 * @param path - Where the config sits, for error messages.
 * @param held - What the field holds, for its messages.
 * @throws At the first setting that does not fit.
 */
export const validateMultipleValues = (
  column: ModelColumn,
  fieldConfig: MultipleValuesFieldConfig,
  name: string,
  path: string,
  held: HeldValueWords
): void => {
  const fieldPlace = `${fieldConfig.type} "${name}"`

  if (Boolean(fieldConfig.multiple) !== (column.dataType === "array")) {
    throw buildConfigError(
      `${path}: ${fieldPlace} holds several ${held.several} only on an array column, with multiple: true, and one ${held.one} on ${held.singleValueColumn}`
    )
  }

  if (
    fieldConfig.max !== undefined &&
    (!fieldConfig.multiple || !isPositiveWholeNumber(fieldConfig.max))
  ) {
    throw buildConfigError(
      `${path}: ${fieldPlace} takes max as a positive whole number, only with multiple: true`
    )
  }
}
