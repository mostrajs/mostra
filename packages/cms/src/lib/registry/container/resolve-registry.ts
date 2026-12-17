import type { MedusaContainer } from "@medusajs/framework/types"
import type { Registry } from "../types/registry"
import type CmsModuleService from "../../../modules/cms/service"
import { CMS_MODULE } from "../../../modules/cms"
import { MedusaError } from "@medusajs/framework/utils"
import { prepareRegistry } from "../definition/prepare-registry"

/**
 * Builds the registry from the config the project passed to the plugin.
 *
 * @param container - The request's or workflow's container.
 * @returns The registry.
 * @throws When the plugin has no config, or the config is invalid.
 */
export const resolveRegistry = (container: MedusaContainer): Registry => {
  const config = container.resolve<CmsModuleService>(CMS_MODULE).getConfig()

  if (!config) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "The CMS plugin was registered without a config"
    )
  }

  return prepareRegistry(config)
}
