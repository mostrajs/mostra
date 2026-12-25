import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { MediaList, MediaListQuery } from "../../../lib/media-provider"

/**
 * Searches the media provider's records. Whether the provider can be searched is for
 * `validate-cms-media-search` to check before it.
 */
export const listCmsMediaStep = createStep(
  "list-cms-media",
  async (input: MediaListQuery, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cmsService.buildMediaProvider(container)
    const media = await provider.list!(input)

    return new StepResponse<MediaList>(media)
  }
)
