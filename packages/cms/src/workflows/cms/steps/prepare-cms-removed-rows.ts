import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { listRemovedRowIds } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsRemovedRowsInput = {
  /** The collection's slug. */
  collection: string
  /** The stored document with its blocks, before the write. */
  before: Record<string, unknown>
  /** The document as read after the write. */
  after: Record<string, unknown>
}

/**
 * Lists the blocks at any depth a save or a publish of the base removed, as `listRemovedRowIds` describes.
 * A delete of the document takes its rows from `deleteCmsDocumentContentStep` instead, which reads every
 * live row, a block of an area the config no longer has included.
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
