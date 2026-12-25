import {
  buildConfigError,
  isPositiveWholeNumber,
  type ContentTypeConfig,
  FieldType,
} from "../../config"
import { TEXT_FIELD_TYPES } from "../constants/field-types"

/**
 * Checks the hints of every text field: `recommendedLength` a positive whole number, and
 * `placeholderFrom` another text field of the same config.
 *
 * @param config - The config, whose `fields` hold the text fields.
 * @param path - Where the config sits, for error messages.
 * @throws At the first text field whose hints do not fit.
 */
export const validateTextFields = (
  config: Pick<ContentTypeConfig, "fields">,
  path: string
): void => {
  const fields = config.fields ?? {}

  for (const [name, fieldConfig] of Object.entries(fields)) {
    if (
      fieldConfig.type !== FieldType.TEXT &&
      fieldConfig.type !== FieldType.TEXTAREA
    ) {
      continue
    }

    const { recommendedLength, placeholderFrom } = fieldConfig.admin ?? {}

    if (
      recommendedLength !== undefined &&
      !isPositiveWholeNumber(recommendedLength)
    ) {
      throw buildConfigError(
        `${path}: field "${name}" takes admin.recommendedLength as a positive whole number`
      )
    }

    if (
      placeholderFrom !== undefined &&
      (placeholderFrom === name ||
        !TEXT_FIELD_TYPES.includes(fields[placeholderFrom]?.type))
    ) {
      throw buildConfigError(
        `${path}: field "${name}" takes its placeholder from "${placeholderFrom}", which is not another text field`
      )
    }
  }
}
