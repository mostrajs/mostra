import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type {
  MediaList,
  MediaListQuery,
} from "../../../lib/media-provider/types/media-list"

/**
 * Searches the media provider's records.
 *
 * @throws `NOT_ALLOWED` when the provider has no `list`, or the config names no provider.
 */
export const listCmsMediaStep = createStep(
  "list-cms-media",
  async (input: MediaListQuery, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cms.buildMediaProvider(container)

    if (!provider.list) {
      const { media } = await cms.getRegistry()

      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `The media provider "${media!.identifier}" does not support search`
      )
    }

    return new StepResponse<MediaList>(await provider.list(input))
  }
)
