import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { listRemovedRowIds } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsRemovedRowsInput = {
  /** The collection's slug. */
  collection: string
  /** The stored document with its blocks, before the write. */
  before: Record<string, unknown>
  /** The document as read after the write, or `null` when the write deleted it. */
  after: Record<string, unknown> | null
}

/**
 * Lists the rows a write of the base removed, the document and its blocks at any depth, as
 * `listRemovedRowIds` describes.
 */
export const prepareCmsRemovedRowsStep = createStep(
  "prepare-cms-removed-rows",
  async (input: PrepareCmsRemovedRowsInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)

    return new StepResponse<string[]>(
      listRemovedRowIds(registry, collection, input.before, input.after)
    )
  }
)
