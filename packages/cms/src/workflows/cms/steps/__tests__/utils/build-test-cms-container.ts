import { CMS_MODULE } from "../../../../../modules/cms"
import type CmsModuleService from "../../../../../modules/cms/service"

/**
 * Builds a container that holds the CMS module alone, and throws for any other key, so a step that
 * resolves something else fails its test.
 *
 * @param cmsService - The CMS module's service.
 * @returns The container.
 */
export const buildTestCmsContainer = (cmsService: CmsModuleService) => ({
  resolve: jest.fn((name: string) => {
    if (name === CMS_MODULE) {
      return cmsService
    }
    throw new Error(`Unexpected dependency: ${name}`)
  }),
})
