import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { RegistryRoute } from "../../../lib/registry"

/**
 * Reads the Admin's pages from the registry: every route of `admin.routes`, in the tree's order, with
 * its parent and its children.
 */
export const listCmsRoutesStep = createStep(
  "list-cms-routes",
  async (_input: void, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { routes } = await cmsService.getRegistry()

    return new StepResponse<RegistryRoute[]>(routes)
  }
)
