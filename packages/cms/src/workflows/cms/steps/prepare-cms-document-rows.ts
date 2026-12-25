import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { listRowReferences, type RowReference } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsDocumentRowsInput = {
  /** The collection's slug. */
  collection: string
  /** The stored document, with its areas under their names. */
  document: Record<string, unknown>
}

/**
 * Lists the rows of a stored document that a translation can name, the document and its blocks at any
 * depth, each with its id and the reference Medusa's Translation module gives its model. It reads the
 * registry, which names each block type's model.
 */
export const prepareCmsDocumentRowsStep = createStep(
  "prepare-cms-document-rows",
  async (input: PrepareCmsDocumentRowsInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)

    return new StepResponse<RowReference[]>(
      listRowReferences(registry, collection, input.document)
    )
  }
)
