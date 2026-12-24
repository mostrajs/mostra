import type { ITranslationModuleService } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
  normalizeLocale,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsLocalization } from "../types/localization"

type StoreLocales = { supported_locales?: { locale_code: string }[] | null }

/**
 * Reads what the CMS needs of Medusa's languages: the documents' base language from the registry, the
 * codes of the store's `supported_locales`, the fields Medusa's translation settings list per model, and
 * the `.translatable()` columns they leave out. A host that turns Medusa's Translation module off has no
 * translatable field and no hidden one.
 *
 * The store's codes are spelled as `normalizeLocale` spells them, as the Store module keeps a code as it
 * was sent, and the Translation module and the CMS's workflows normalize theirs.
 */
export const getCmsLocalizationStep = createStep(
  "get-cms-localization",
  async (_input: void, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const translationService = container.resolve<
      ITranslationModuleService | undefined
    >(Modules.TRANSLATION, { allowUnregistered: true })
    const [registry, { data }, translatableFields, hiddenFields] =
      await Promise.all([
        cmsService.getRegistry(),
        query.graph({
          entity: "store",
          fields: ["id", "supported_locales.locale_code"],
          pagination: { take: 1 },
        }),
        translationService?.getTranslatableFields() ?? {},
        translationService?.getInactiveTranslatableFields() ?? {},
      ])
    const [store] = data as StoreLocales[]
    const storeLocales = (store?.supported_locales ?? []).map(
      ({ locale_code }) => normalizeLocale(locale_code)
    )

    return new StepResponse<CmsLocalization>({
      default_locale: registry.defaultLocale,
      store_locales: storeLocales,
      translatable_fields: translatableFields,
      hidden_fields: hiddenFields,
    })
  }
)
