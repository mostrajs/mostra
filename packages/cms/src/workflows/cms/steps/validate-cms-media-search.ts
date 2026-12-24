import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isSearchableProvider } from "../../../lib/media-provider"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

/**
 * Refuses a search of the media library when the config names no media provider, or names one without
 * `list`, so `list-cms-media` searches only a provider that can.
 *
 * @throws `NOT_ALLOWED` when the provider has no `list`, or the config names no provider.
 */
export const validateCmsMediaSearchStep = createStep(
  "validate-cms-media-search",
  async (_input: void, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cmsService.buildMediaProvider(container)

    if (!isSearchableProvider(provider)) {
      const { media } = await cmsService.getRegistry()

      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `The media provider "${media!.identifier}" does not support search`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
