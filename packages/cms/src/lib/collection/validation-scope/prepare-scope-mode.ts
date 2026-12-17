import type {
  CollectionConfig,
  ValidationScopeMode,
} from "../../config/types/collection"
import { validateAllowedValue } from "../../config/validate-allowed-value"
import { VALIDATION_SCOPE_MODES } from "../constants/validation-scope"

/**
 * Prepares what a save of the collection checks together: the config's `validationScope`, `"section"` by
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
  const mode = config.validationScope ?? "section"

  validateAllowedValue(
    mode,
    VALIDATION_SCOPE_MODES,
    `${path}: "validationScope"`
  )

  return mode
}
