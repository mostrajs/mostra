import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CmsVersionRecord } from "../types/version-record"

export type ValidateCmsRestoreInput = {
  /** The version to restore; its snapshot is not read. */
  version: Pick<CmsVersionRecord, "locale">
}

/**
 * Refuses **Restore** of a language's version, which holds translations and not the document's fields,
 * so the base would save them as its own.
 *
 * @throws `NOT_ALLOWED` for a version with a locale.
 */
export const validateCmsRestoreStep = createStep(
  "validate-cms-restore",
  async (input: ValidateCmsRestoreInput) => {
    if (input.version.locale !== null) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `This version holds the "${input.version.locale}" translations. Restoring a language's version is not available yet.`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
