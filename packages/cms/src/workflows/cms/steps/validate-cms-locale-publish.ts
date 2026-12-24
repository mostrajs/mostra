import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CmsVersionStamp } from "../types/version-record"
import { isDraftVersion } from "../utils/is-draft-version"

export type ValidateCmsLocalePublishInput = {
  /** The language, as Medusa spells it. */
  locale: string
  /** The language's latest version, or none for a language never saved. */
  latest_version: CmsVersionStamp | undefined
}

/**
 * Refuses **Publish** of a language with nothing to publish: its latest version is not a draft, or it has
 * no version at all.
 *
 * @throws `NOT_ALLOWED` when the language has no draft.
 */
export const validateCmsLocalePublishStep = createStep(
  "validate-cms-locale-publish",
  async (input: ValidateCmsLocalePublishInput) => {
    if (!isDraftVersion(input.latest_version)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `"${input.locale}" has no draft to publish.`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
