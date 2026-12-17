import type {
  CollectionConfig,
  ValidationScopeMode,
} from "../../config/types/collection"
import { validateAllowedValue } from "../../config/validate-allowed-value"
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

  validateAllowedValue(
    mode,
    VALIDATION_SCOPE_MODES,
    `${path}: "validationScope"`
  )

  return mode
}
