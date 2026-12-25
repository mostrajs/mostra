import {
  type CollectionConfig,
  ValidationScopeMode,
  validateAllowedValue,
} from "../../config"

/**
 * Prepares what a save of the collection checks together: the config's `validationScope`, `SECTION` by
 * default.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @returns The mode, its default filled in.
 * @throws When the value is unknown.
 */
export const prepareScopeMode = (
  config: CollectionConfig,
  path: string
): ValidationScopeMode => {
  const mode = config.validationScope ?? ValidationScopeMode.SECTION

  validateAllowedValue(
    mode,
    Object.values(ValidationScopeMode),
    `${path}: "validationScope"`
  )

  return mode as ValidationScopeMode
}
