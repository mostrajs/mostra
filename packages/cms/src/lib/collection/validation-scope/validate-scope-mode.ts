import { buildConfigError } from "../../config/build-config-error"
import type {
  CollectionConfig,
  ValidationScopeMode,
} from "../../config/types/collection"
import { VALIDATION_SCOPE_MODES } from "../constants/validation-scope"

/**
 * Checks what a save of the collection checks together and returns it, `"section"` by default.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @returns The collection's `validationScope`, its default filled in.
 * @throws When the value is unknown.
 */
export const validateScopeMode = (
  config: CollectionConfig,
  path: string
): ValidationScopeMode => {
  const mode = config.validationScope ?? "section"

  if (!VALIDATION_SCOPE_MODES.includes(mode)) {
    throw buildConfigError(
      `${path}: "validationScope" needs ${VALIDATION_SCOPE_MODES.map((known) => `"${known}"`).join(" or ")}`
    )
  }

  return mode
}
