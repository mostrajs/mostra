import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isPublishedRow } from "../../../lib/document"
import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "../utils/is-draft-version"

export type ValidateCmsDiscardInput = {
  /** The document as stored. */
  stored: DocumentRow
  /** Its latest version, if it has one. */
  latest?: CmsVersionRecord
  /** Its newest published version, if it has one. */
  published?: CmsVersionRecord
}

/**
 * Refuses a discard with nothing to discard or nothing to return to. Otherwise returns the version the
 * document goes back to: its newest published one, which matches the row the store serves. The discarded
 * drafts stay in the history.
 *
 * @throws `NOT_ALLOWED` for a document with no draft waiting over its published content, and for one
 * published before versions, which has no published version to return to.
 */
export const validateCmsDiscardStep = createStep(
  "validate-cms-discard",
  async (input: ValidateCmsDiscardInput) => {
    if (!isPublishedRow(input.stored) || !isDraftVersion(input.latest)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" has no unpublished changes to discard`
      )
    }

    if (!input.published) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" has no published version to return to`
      )
    }

    return new StepResponse<CmsVersionRecord>(input.published)
  }
)
