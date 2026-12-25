import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CreateCmsVersionInput } from "../../../modules/cms/service"
import type { CmsVersionRecord } from "../types/version-record"

/** What the compensation undoes: the version created, and the one that was latest before it. */
type CreatedVersion = { id: string; previous_latest_id: string | null }

/**
 * Records a new version of a document as the latest of its stream, numbered after the stream's highest
 * one, through the `cms` service's `createNextCmsVersion`, and returns it.
 *
 * Before writing it reads the stream's version that is latest now, so the compensation can give the
 * flag back: it deletes the new version, then makes the previous one latest again, in that order, as the
 * unique index allows one latest version per stream at a time.
 */
export const createCmsVersionStep = createStep(
  "create-cms-version",
  async (input: CreateCmsVersionInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const previousLatestId = await cmsService.findLatestVersionId(input)
    const version = await cmsService.createNextCmsVersion(input)

    return new StepResponse<CmsVersionRecord, CreatedVersion>(
      version as CmsVersionRecord,
      { id: version.id, previous_latest_id: previousLatestId }
    )
  },
  async (created: CreatedVersion | undefined, { container }) => {
    if (!created) {
      return
    }

    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)

    await cmsService.deleteMostraCmsVersions([created.id])
    await cmsService.updateLatestVersion({
      from: null,
      to: created.previous_latest_id,
    })
  }
)
