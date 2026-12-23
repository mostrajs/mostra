import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsLocalization } from "../types/localization"
import { listTranslatableFields } from "../utils/list-translatable-fields"

export type ValidateCmsLocaleInput = {
  /** The collection's slug. */
  collection: string
  /** The language, as Medusa spells it. */
  locale: string
  /** The base language, the store's locales and Medusa's translation settings. */
  localization: CmsLocalization
}

/**
 * Refuses a language a document of the collection cannot be translated into: the base language, whose
 * values are the document's own columns, a locale the store does not list, and any locale in a collection
 * with no translatable field, which covers a host that turned Medusa's Translation module off.
 *
 * The messages name no collection: its label may be a key of the Admin's translations.
 *
 * @throws `INVALID_DATA` at the first of the three.
 */
export const validateCmsLocaleStep = createStep(
  "validate-cms-locale",
  async (input: ValidateCmsLocaleInput, { container }) => {
    const { locale, localization } = input

    if (locale === localization.default_locale) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `"${locale}" is the base language. Its values are the document's own, so they have no translation.`
      )
    }

    if (!localization.store_locales.includes(locale)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `"${locale}" is not one of the store's locales. Add it in Settings → Store to translate into it.`
      )
    }

    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const fields = listTranslatableFields(
      registry,
      collection,
      localization.translatable_fields
    )

    if (!hasTranslatableField(fields)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "This collection has no field to translate."
      )
    }

    return new StepResponse<void>(undefined)
  }
)

/**
 * Tells whether a model of the collection has a field to translate.
 *
 * @param fields - The names of the translatable fields per model reference.
 * @returns Whether one model has one.
 */
const hasTranslatableField = (fields: Record<string, string[]>): boolean =>
  Object.values(fields).some((names) => names.length > 0)
