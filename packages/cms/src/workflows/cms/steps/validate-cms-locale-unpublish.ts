import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  hasLiveTranslation,
  type LiveTranslations,
} from "../../../lib/document"

export type ValidateCmsLocaleUnpublishInput = {
  /** The language, as Medusa spells it. */
  locale: string
  /** The live translations of the document's rows in the language. */
  live: LiveTranslations
}

/**
 * Refuses **Unpublish** of a language the store does not answer: no row has a translation in it.
 *
 * @throws `NOT_ALLOWED` when nothing of the language is live.
 */
export const validateCmsLocaleUnpublishStep = createStep(
  "validate-cms-locale-unpublish",
  async (input: ValidateCmsLocaleUnpublishInput) => {
    if (!hasLiveTranslation(input.live)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `"${input.locale}" has no translation in the store.`
      )
    }

    return new StepResponse<void>(undefined)
  }
)
