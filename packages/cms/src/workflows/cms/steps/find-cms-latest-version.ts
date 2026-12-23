import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsVersionRecord } from "../types/version-record"
import { listVersionColumns } from "../utils/list-version-columns"

export type FindCmsLatestVersionInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The stream: `null` for the base values and the layout of blocks, or a language's code. */
  locale: string | null
  /** Read the snapshot too; left out, the version stays light. */
  with_snapshot?: boolean
}

/**
 * Reads the latest live version of one stream of a document: the version the Admin edits. It returns
 * none for a document saved before versions and for a language never saved, so the caller decides what
 * a missing version means.
 */
export const findCmsLatestVersionStep = createStep(
  "find-cms-latest-version",
  async (input: FindCmsLatestVersionInput, { container }) => {
    const select = listVersionColumns(input.with_snapshot)
    const [latest] = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .listMostraCmsVersions(
        {
          collection: input.collection,
          document_id: input.document_id,
          locale: input.locale,
          latest: true,
        },
        { select, take: 1 }
      )

    return new StepResponse<CmsVersionRecord | undefined>(
      latest as CmsVersionRecord | undefined
    )
  }
)
