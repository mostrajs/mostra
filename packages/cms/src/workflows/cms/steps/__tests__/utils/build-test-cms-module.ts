import type { Logger } from "@medusajs/framework/types"
import type { Config } from "../../../../../lib/config/types/config"
import CmsModuleService from "../../../../../modules/cms/service"

/**
 * Builds the CMS module's service on a config, as a step resolves it from its container. Each call
 * gives a service of its own, so each test starts from a registry not built yet.
 *
 * @param config - The config the project passes to the plugin, or none.
 * @returns The service, with a logger that records its errors.
 */
export const buildTestCmsModule = (config?: Config): CmsModuleService => {
  const logger = { error: jest.fn() } as unknown as Logger

  return new CmsModuleService({ logger }, { config })
}
