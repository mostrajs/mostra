import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ClientMediaProvider } from "../../../lib/media"
import { isSearchableProvider } from "../../../lib/media-provider"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

/**
 * Reads what the Admin's picker needs of the media provider, from the provider itself: whether it can
 * be searched, and the largest upload. Answers `null` for a config without a provider.
 */
export const getCmsMediaProviderStep = createStep(
  "get-cms-media-provider",
  async (_input: void, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { media } = await cmsService.getRegistry()

    if (!media) {
      return new StepResponse<ClientMediaProvider>(null)
    }

    const provider = await cmsService.buildMediaProvider(container)

    return new StepResponse<ClientMediaProvider>({
      searchable: isSearchableProvider(provider),
      maxFileSize: provider.maxFileSize,
    })
  }
)
