import type { ManagerFormFieldConfig } from "../../types/field-config"

/**
 * Prepares a field's config for its input: with the placeholder that another field gives, and disabled while
 * the form is locked.
 *
 * @param config - The field's config.
 * @param placeholderValue - The value of the field that gives the placeholder. An empty one, or one that is
 * no text, leaves the config's own placeholder.
 * @param isLocked - Whether the form is locked.
 * @returns The config the input gets.
 */
export const prepareShownConfig = (
  config: ManagerFormFieldConfig,
  placeholderValue: unknown,
  isLocked: boolean
): ManagerFormFieldConfig => {
  const shownConfig = { ...config, disabled: config.disabled || isLocked }

  if (typeof placeholderValue === "string" && placeholderValue) {
    shownConfig.placeholder = placeholderValue
  }

  return shownConfig
}
