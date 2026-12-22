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
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cms.buildMediaProvider(container)

    return new StepResponse<MediaList>(await provider.list!(input))
  }
)
