import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { DocumentRow } from "../types/document"

export type PrepareCmsUnpublishInput = {
  /** The collection's slug. */
  collection: string
  /** The document as stored. */
  stored: DocumentRow
}

/**
 * Decides the call that unpublishes a document: an update of its status back to `draft`, with
 * `mostra_published_at` cleared. Whether the document is published is for `validate-cms-unpublish` to check.
 */
export const prepareCmsUnpublishStep = createStep(
  "prepare-cms-unpublish",
  async (input: PrepareCmsUnpublishInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { collection } = await cms.getCollection(input.collection)

    return new StepResponse<DocumentWrite>({
      create: [],
      delete: [],
      update: [
        {
          key: collection.key,
          rows: [
            {
              id: input.stored.id,
              mostra_status: "draft",
              mostra_published_at: null,
            },
          ],
        },
      ],
    })
  }
)
