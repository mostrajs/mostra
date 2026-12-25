import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import { validateNotBaseLocale } from "../utils/validate-not-base-locale"

export type ValidateCmsVersionLocaleInput = {
  /** The language, as Medusa spells it. */
  locale: string
}

/**
 * Refuses the base language on a read of a language's history, as the base stream's versions have no
 * locale. A locale the store no longer lists passes, as its history stays readable.
 *
 * @throws `INVALID_DATA` when the language is the base language.
 */
export const validateCmsVersionLocaleStep = createStep(
  "validate-cms-version-locale",
  async (input: ValidateCmsVersionLocaleInput, { container }) => {
    const registry = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getRegistry()

    validateNotBaseLocale(input.locale, registry.defaultLocale)

    return new StepResponse<void>(undefined)
  }
)
