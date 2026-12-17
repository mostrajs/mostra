import { buildConfigError } from "../../config/build-config-error"
import { isPositiveWholeNumber } from "../../config/utils/is-positive-whole-number"
import { TEXT_TYPES } from "../constants/field-types"
import type { ContentTypeConfig } from "../../config/types/content-type"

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

  for (const [name, override] of Object.entries(fields)) {
    if (override.type !== "text" && override.type !== "textarea") {
      continue
    }

    const { recommendedLength, placeholderFrom } = override.admin ?? {}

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
        !TEXT_TYPES.includes(fields[placeholderFrom]?.type))
    ) {
      throw buildConfigError(
        `${path}: field "${name}" takes its placeholder from "${placeholderFrom}", which is not another text field`
      )
    }
  }
}
