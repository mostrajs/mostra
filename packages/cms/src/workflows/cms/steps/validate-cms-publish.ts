import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isPublishedRow } from "../../../lib/document"
import type { DocumentRow } from "../types/document"
import type { CmsVersionStamp } from "../types/version-record"
import { isDraftVersion } from "../utils/is-draft-version"

export type ValidateCmsPublishInput = {
  /** The document as stored; only its id and status are read. */
  stored: Pick<DocumentRow, "id" | "mostra_status">
  /** Its latest version, if it has one; its snapshot is not read. */
  latest_version?: CmsVersionStamp
}

/**
 * Refuses to publish a document that has nothing new to publish: it is published, and no draft waits over
 * its published content.
 *
 * @throws `NOT_ALLOWED` when the publish is refused.
 */
export const validateCmsPublishStep = createStep(
  "validate-cms-publish",
  async (input: ValidateCmsPublishInput) => {
    const isPublished = isPublishedRow(input.stored)
    const hasDraft = isDraftVersion(input.latest_version)

    if (isPublished && !hasDraft) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" is already published`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
