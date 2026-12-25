import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { Media } from "../../../lib/media-provider"
import { matchesMimeType } from "../../../shared/media/matches-mime-type"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type CreateCmsMediaInput = {
  filename: string
  mimeType: string
  /** The file's content in base64, as a workflow's input carries it; a Buffer would not survive it. */
  content: string
}

/**
 * Stores a file through the config's media provider, under the name its `normalizeFilename` gives, and
 * answers its record. Refuses a file of a type outside the provider's `mimeTypes`, when it has them, and
 * one over its `maxFileSize`, for a caller that skips the route's parser.
 *
 * Compensation: the provider's `delete` removes the stored file.
 *
 * @throws `INVALID_DATA` for a file of a type the provider does not take or over the limit,
 * `NOT_ALLOWED` without a media provider.
 */
export const createCmsMediaStep = createStep(
  "create-cms-media",
  async (input: CreateCmsMediaInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cmsService.buildMediaProvider(container)
    const { mimeTypes } = provider

    if (mimeTypes && !matchesMimeType(input.mimeType, mimeTypes)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The file type "${input.mimeType}" is not allowed`
      )
    }

    const content = Buffer.from(input.content, "base64")

    if (content.length > provider.maxFileSize) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The file is larger than ${provider.maxFileSize} bytes`
      )
    }

    const media = await provider.upload({
      filename: provider.normalizeFilename(input.filename),
      mimeType: input.mimeType,
      content,
    })

    return new StepResponse<Media, Media>(media, media)
  },
  async (media, { container }) => {
    if (!media) {
      return
    }

    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const provider = await cmsService.buildMediaProvider(container)

    await provider.delete(media)
  }
)
