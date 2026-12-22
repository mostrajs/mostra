import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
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
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cms.buildMediaProvider(container)

    if (!provider.list) {
      const { media } = await cms.getRegistry()

      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `The media provider "${media!.identifier}" does not support search`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
