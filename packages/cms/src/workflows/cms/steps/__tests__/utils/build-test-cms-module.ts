import type { Config } from "../../../../../lib/config/types/config"
import { prepareRegistry } from "../../../../../lib/registry/definition/prepare-registry"
import CmsModuleService from "../../../../../modules/cms/service"

/**
 * Builds the CMS module's service on a config, as a step resolves it from its container, with the
 * registry the module's loader builds from the config.
 *
 * @param config - The config the project passes to the plugin.
 * @returns The service.
 */
export const buildTestCmsModule = (config: Config): CmsModuleService =>
  new CmsModuleService({ registry: prepareRegistry(config) }, { config })
