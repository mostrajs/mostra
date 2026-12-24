import { buildConfigError, type FieldConfig } from "../../config"
import type { ModelColumn } from "../../model"
import { DEFAULT_VALUE_FIELD_TYPES } from "../constants/field-types"
import { isRequiredByModel } from "./utils/is-required-by-model"
import type { RegistryField } from "../admin-shared/types/field"
import { FieldRequired } from "../../../shared/field/constants/field-required"

/**
 * Checks that a field whose column is not nullable gets a value from the config. The value comes from its
 * `defaultValue`, or a `serverValidation` refuses an empty one. The model's default does not count, as the
 * CMS never uses it for a listed column.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config.
 * @param required - When the field's schemas require it, from `findFieldRequired`.
 * @param path - Where the config sits, for error messages.
 * @throws When the column is required and the field's `serverValidation` takes an empty value.
 */
export const validateRequiredField = (
  column: ModelColumn,
  fieldConfig: FieldConfig,
  required: RegistryField["required"],
  path: string
): void => {
  if (
    !isRequiredByModel(column, fieldConfig) ||
    required === FieldRequired.ALWAYS
  ) {
    return
  }

  throw buildConfigError(
    DEFAULT_VALUE_FIELD_TYPES.includes(fieldConfig.type)
      ? `${path}: "${column.name}" is required by its column, so its field needs a "defaultValue", or a "serverValidation" that refuses an empty value`
      : `${path}: "${column.name}" is required by its column, so its field's "serverValidation" must refuse an empty value`
  )
}
