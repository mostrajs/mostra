import { normalizeLocale } from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsTranslationsStep } from "../steps/prepare-cms-translations"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { findDraftSnapshot } from "../utils/find-draft-snapshot"

export type GetCmsDocumentLocaleWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The language, in any case, such as `de-de`. */
  locale: string
}

/**
 * Reads one language of a document for the Admin: its latest draft, or the live translations of the
 * document's rows when it has none, its latest version, and whether the store answers a translation in
 * it. A collection without drafts has no version to show, as for the base values.
 *
 * Step order:
 *   1. getCmsCollectionStep - reads whether the collection has drafts
 *   2. getCmsDocumentStep - reads the stored document with its blocks, or throws `NOT_FOUND`
 *   3. getCmsLocalizationStep - reads the base language, the store's locales and Medusa's translation
 *      settings
 *   4. validateCmsLocaleStep - refuses the base language, a locale outside the store, and a collection
 *      with no translatable field
 *   5. prepareCmsDocumentRowsStep - lists the document's rows, the document and its blocks at any depth
 *   6. listCmsTranslationsStep - reads the live translations of the rows in the language
 *   7. when("get-cms-locale-version"), with drafts: findCmsLatestVersionStep - reads the language's
 *      latest version with its snapshot
 *   8. prepareCmsTranslationsStep - picks what the form edits, the latest draft or the live
 *      translations, a `richtext` value as its document
 *
 * Steps 1 to 3 run at once in one parallelize(). The check runs before the reads it guards, so a refused
 * language reads nothing more, and the version is read in a when(), which a parallelize() does not take.
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const getCmsDocumentLocaleWorkflow = createWorkflow(
  "get-cms-document-locale",
  (input: GetCmsDocumentLocaleWorkflowInput) => {
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      locale: normalizeLocale(input.locale),
    }))
    const [collectionFlags, document, localization] = parallelize(
      getCmsCollectionStep({ collection: request.collection }),
      getCmsDocumentStep({ collection: request.collection, id: request.id }),
      getCmsLocalizationStep()
    )

    validateCmsLocaleStep({
      collection: request.collection,
      locale: request.locale,
      localization,
    })

    const rows = prepareCmsDocumentRowsStep({
      collection: request.collection,
      document,
    })
    const referenceIds = transform({ rows }, ({ rows }) =>
      rows.map(({ id }) => id)
    )
    const live = listCmsTranslationsStep({
      reference_ids: referenceIds,
      locale: request.locale,
    })
    const latestVersion = when(
      "get-cms-locale-version",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() =>
      findCmsLatestVersionStep({
        collection: request.collection,
        document_id: request.id,
        locale: request.locale,
        with_snapshot: true,
      })
    )
    const preparedTranslations = prepareCmsTranslationsStep({
      collection: request.collection,
      rows,
      live,
      draft_snapshot: transform({ latestVersion }, ({ latestVersion }) =>
        findDraftSnapshot(latestVersion)
      ),
    })
    const adminDocumentLocale = transform(
      { request, preparedTranslations, latestVersion, live },
      ({ request, preparedTranslations, latestVersion, live }) =>
        buildAdminDocumentLocale(
          request.locale,
          preparedTranslations.translations,
          latestVersion,
          live
        )
    )

    return new WorkflowResponse(adminDocumentLocale)
  }
)
