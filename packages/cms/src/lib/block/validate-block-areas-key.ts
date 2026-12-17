import type { BlockConfig } from "../config/types/block"
import { buildConfigError } from "../config/build-config-error"

/**
 * Checks that a block does not declare its areas under `repeaters`, their earlier key, which a JS
 * config can still give and which would otherwise be dropped without a word.
 *
 * @param config - The block's config.
 * @param path - Where the config sits, for error messages.
 * @throws When the block has `repeaters`.
 */
export const validateBlockAreasKey = (
  config: BlockConfig,
  path: string
): void => {
  if ("repeaters" in config) {
    throw buildConfigError(`${path}: "repeaters" is now "areas"`)
  }
}
