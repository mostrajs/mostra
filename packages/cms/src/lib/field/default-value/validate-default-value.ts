import { z } from "@medusajs/framework/zod"
import { buildConfigError, type FieldConfig, FieldType } from "../../config"
import type { ModelColumn } from "../../model"
import { buildValueSchema } from "../admin-shared/schema/build-value-schema"
import { DEFAULT_VALUE_FIELD_TYPES } from "../constants/field-types"
import { isFilled } from "../admin-shared/utils/is-filled"
import type { RegistryField } from "../admin-shared/types/field"

/**
 * Checks a field's `defaultValue` as a save would check it. The field's type takes one, and its column is not
 * unique. The value is not empty, fits the field and passes its `serverValidation`. The
 * `serverPublishValidation` is not asked, as a draft may start incomplete.
 *
 * @param column - The field's column.
 * @param fieldConfig - The field's config, its `serverValidation` checked.
 * @param field - The field, prepared.
 * @param path - Where the config sits, for error messages.
 * @throws At the first problem of the value.
 */
export const validateDefaultValue = (
  column: ModelColumn,
  fieldConfig: FieldConfig,
  field: RegistryField,
  path: string
): void => {
  const { name, kind, defaultValue } = field
  const where = `${path}: field "${name}"`

  if (defaultValue === undefined) {
    return
  }

  // The types refuse it. A config written in JavaScript can still give it.
  if (!DEFAULT_VALUE_FIELD_TYPES.includes(fieldConfig.type)) {
    throw buildConfigError(
      `${where} of type "${fieldConfig.type}" takes no "defaultValue"`
    )
  }

  if (column.unique) {
    throw buildConfigError(
      `${where} is unique, so it takes no "defaultValue", as a second document could not be created with it`
    )
  }

  if (!isFilled(field, defaultValue)) {
    throw buildConfigError(
      `${where} has an empty "defaultValue". Leave the key out for a field that starts empty`
    )
  }

  const schemaResult = buildValueSchema(z, field).safeParse(defaultValue)

  // The schema takes a `Date` too, which a caller of the workflow may send. The config's is a text.
  if (
    !schemaResult.success ||
    (kind === FieldType.DATE && typeof defaultValue !== "string")
  ) {
    const reason =
      kind === FieldType.DATE
        ? 'give an ISO date and time with an offset, such as "2026-01-31T10:00:00Z"'
        : schemaResult.error?.issues[0].message

    throw buildConfigError(
      `${where} has a "defaultValue" that does not fit it: ${reason}`
    )
  }

  const serverValidationResult =
    fieldConfig.serverValidation?.safeParse(defaultValue)

  if (serverValidationResult && !serverValidationResult.success) {
    throw buildConfigError(
      `${where} has a "defaultValue" its "serverValidation" refuses: ${serverValidationResult.error.issues[0].message}`
    )
  }
}
