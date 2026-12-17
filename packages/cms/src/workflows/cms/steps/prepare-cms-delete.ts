import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getCollection } from "../../../lib/registry/container/get-collection"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { DocumentRow } from "../types/document"

export type PrepareCmsDeleteInput = {
  /** The collection's slug. */
  collection: string
  /** The document as stored. */
  stored: DocumentRow
}

/**
 * Decides the call that deletes a document: a soft delete of its row, which the models' cascades carry
 * to its areas and blocks.
 */
export const prepareCmsDeleteStep = createStep(
  "prepare-cms-delete",
  async (input: PrepareCmsDeleteInput, { container }) => {
    const { collection } = getCollection(container, input.collection)

    return new StepResponse<DocumentWrite>({
      create: [],
      update: [],
      delete: [{ key: collection.key, ids: [input.stored.id] }],
    })
  }
)
