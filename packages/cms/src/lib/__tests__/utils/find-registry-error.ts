import type { Config } from "../../config/types/config"
import { prepareRegistry } from "../../registry/definition/prepare-registry"

/**
 * Builds the registry of a config and finds the error it throws.
 *
 * @param config - The config.
 * @returns The error's message, or an empty text when the registry was built.
 */
export const findRegistryError = (config: Config): string => {
  try {
    prepareRegistry(config)

    return ""
  } catch (error) {
    return (error as Error).message
  }
}
