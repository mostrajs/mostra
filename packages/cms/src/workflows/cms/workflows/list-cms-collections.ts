import {
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { getCmsMediaProviderStep } from "../steps/get-cms-media-provider"
import { listCmsCollectionsStep } from "../steps/list-cms-collections"
import { listCmsRoutesStep } from "../steps/list-cms-routes"

/**
 * Lists the registered collections for the Admin, each with its number of documents and the fields an
 * editor may translate, the Admin's routes, what the media picker needs of the media provider, and the
 * languages a document can be translated into. A collection's texts are strings or translations, which
 * the Admin resolves in the editor's language.
 *
 * Step order:
 *   1. getCmsLocalizationStep - reads the base language, the store's locales and Medusa's translation
 *      settings
 *   2. listCmsRoutesStep - reads the Admin's routes from the registry, in the tree's order
 *   3. getCmsMediaProviderStep - reads whether the provider can be searched, and its upload limit
 *   4. listCmsCollectionsStep - reads the registry and counts each collection's documents, marking the
 *      fields the translation settings list
 *
 * The first three run at once in one parallelize(). The collections wait for the settings.
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const listCmsCollectionsWorkflow = createWorkflow(
  "list-cms-collections",
  () => {
    const [localization, routes, mediaProvider] = parallelize(
      getCmsLocalizationStep(),
      listCmsRoutesStep(),
      getCmsMediaProviderStep()
    )
    const translatableFields = transform(
      { localization },
      ({ localization }) => localization.translatable_fields
    )
    const collections = listCmsCollectionsStep({
      translatable_fields: translatableFields,
    })
    // The base language is no language to translate into.
    const clientLocalization = transform(
      { localization },
      ({ localization }) => ({
        defaultLocale: localization.default_locale,
        locales: localization.store_locales.filter(
          (code) => code !== localization.default_locale
        ),
      })
    )

    return new WorkflowResponse({
      collections,
      routes,
      media_provider: mediaProvider,
      localization: clientLocalization,
    })
  }
)
