import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isPublishedRow } from "../../../lib/document"
import type { DocumentRow } from "../types/document"

export type ValidateCmsUnpublishInput = {
  /** The document as stored; only its id and status are read. */
  stored: Pick<DocumentRow, "id" | "mostra_status">
}

/**
 * Refuses to unpublish a document that is not published.
 *
 * @throws `NOT_ALLOWED` when the unpublish is refused.
 */
export const validateCmsUnpublishStep = createStep(
  "validate-cms-unpublish",
  async (input: ValidateCmsUnpublishInput) => {
    if (!isPublishedRow(input.stored)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" is not published`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
