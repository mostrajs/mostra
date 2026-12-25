import { asValue } from "@medusajs/framework/awilix"
import type { LoaderOptions } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type { Config } from "../../../lib/config"
import { prepareRegistry } from "../../../lib/registry"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import type { CmsModuleOptions } from "../types/module-options"

/**
 * Builds the registry from the plugin's config and registers it as `registry` in the module's
 * container, where the service reads it, and logs that the config is valid. A config that breaks a
 * rule, or no config, stops Medusa's start. The error goes to the log under the plugin's prefix first,
 * as Medusa's own line drops the message of a `MedusaError`.
 *
 * @param loader - What Medusa gives a module's loader.
 * @param loader.container - The module's container.
 * @param loader.options - The plugin options.
 * @param loader.logger - Medusa's logger.
 * @throws `UNEXPECTED_STATE` without a config, or the config's own error.
 */
export const registerRegistry = async ({
  container,
  options,
  logger,
}: LoaderOptions<CmsModuleOptions>): Promise<void> => {
  try {
    const registry = prepareRegistry(getPluginConfig(options))

    container.register("registry", asValue(registry))

    const collectionCount = Object.keys(registry.collections).length
    const blockTypeCount = Object.keys(registry.blocks).length

    logger?.info(
      `${LOG_PREFIX} The CMS config is valid: ${collectionCount} collections, ${blockTypeCount} block types`
    )
  } catch (error) {
    logger?.error(`${LOG_PREFIX} ${(error as Error).message}`)

    throw error
  }
}

/**
 * Takes the config from the plugin options.
 *
 * @param options - The plugin options.
 * @returns The config.
 * @throws `UNEXPECTED_STATE` when the plugin was registered without one.
 */
const getPluginConfig = (options?: CmsModuleOptions): Config => {
  if (!options?.config) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "The CMS plugin was registered without a config"
    )
  }

  return options.config
}
