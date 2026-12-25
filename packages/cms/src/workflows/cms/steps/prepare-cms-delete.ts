import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { DocumentWrite } from "../../../lib/document"

export type PrepareCmsDeleteInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
}

/**
 * Decides the call that deletes a document: a soft delete of its row, which the models' cascades carry
 * to its areas and blocks.
 */
export const prepareCmsDeleteStep = createStep(
  "prepare-cms-delete",
  async (input: PrepareCmsDeleteInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { collection } = await cmsService.getCollection(input.collection)

    return new StepResponse<DocumentWrite>({
      create: [],
      update: [],
      delete: [{ serviceKey: collection.key, ids: [input.id] }],
    })
  }
)
