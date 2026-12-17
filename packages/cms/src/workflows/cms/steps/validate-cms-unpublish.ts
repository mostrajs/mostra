import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { DocumentRow } from "../types/document"

export type ValidateCmsUnpublishInput = {
  /** The document as stored. */
  stored: DocumentRow
}

/**
 * Refuses to unpublish a document that is not published.
 *
 * @throws `NOT_ALLOWED` when the unpublish is refused.
 */
export const validateCmsUnpublishStep = createStep(
  "validate-cms-unpublish",
  async (input: ValidateCmsUnpublishInput) => {
    if (input.stored.mostra_status !== "published") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" is not published`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
