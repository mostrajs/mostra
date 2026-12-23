import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import {
  normalizeLocale,
  TRANSLATION_LIST_CACHE_TAG,
} from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { DocumentTranslations } from "../../../lib/document"
import { clearCmsCacheStep } from "../steps/clear-cms-cache"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsTranslationDraftStep } from "../steps/prepare-cms-translation-draft"
import { prepareCmsTranslationWritesStep } from "../steps/prepare-cms-translation-writes"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsHiddenTranslationsStep } from "../steps/validate-cms-hidden-translations"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsTranslationsStep } from "../steps/validate-cms-translations"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { pickDraftSnapshot } from "../utils/pick-draft-snapshot"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"

export type UpdateCmsDocumentLocaleInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who translates the document. */
  actor_id: string
  /** The language, in any case, such as `de-de`. */
  locale: string
  /** The translations to change, keyed by row id, then by field; a row or a field left out stays as it was. */
  translations: DocumentTranslations
  /** The number of the language's version the editor's form showed; `null` for a language without versions. */
  base_version?: number | null
}

/**
 * Saves a language's translations of a document, and returns the language's state.
 *
 * With drafts, the save records a draft version of the language's stream and writes nothing live: the
 * translations go to the store at **Publish** of the language. The version starts from the latest draft,
 * or from the live translations when a draft starts, and the save's translations are laid over it by row
 * and by field (T8). Without drafts, the fields the save sends go live at once, over the live
 * translations, and no version is recorded.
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
 *   7. when("get-cms-locale-saved-version"), with drafts: listCmsVersionsStep - reads the language's
 *      latest version with its snapshot
 *   8. validateCmsBaseVersionStep - refuses a save from a version of the language that is no longer the
 *      latest
 *   9. validateCmsTranslationsStep - refuses a row that is not the document's, a field that cannot be
 *      translated, a value its field or the host's rules of a save refuse, and a translation of an empty
 *      original
 *   10. when("record-cms-locale-draft"), with drafts: prepareCmsTranslationDraftStep, which lays the
 *       save over the draft's start -> createCmsDocumentVersionWorkflow, which records the draft version
 *   11. when("write-cms-locale-live"), without drafts: prepareCmsTranslationWritesStep, which decides the
 *       writes over the live translations -> validateCmsHiddenTranslationsStep, which refuses writes
 *       that would erase values Medusa's settings hide -> batchTranslationsWorkflow, which writes them
 *       (T10) -> clearCmsCacheStep, which clears the cached reads in every language ->
 *       listCmsTranslationsStep, which reads them back
 *   12. prepareCmsTranslationDraftStep - picks what the form edits now, a `richtext` value as its document
 *
 * Steps 1 to 3 run at once in one parallelize().
 *
 * During compensation the version workflow removes its version, and `batchTranslationsWorkflow` undoes
 * its writes.
 */
export const updateCmsDocumentLocaleWorkflow = createWorkflow(
  "update-cms-document-locale",
  (input: UpdateCmsDocumentLocaleInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its body.
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      actor_id: input.actor_id,
      locale: normalizeLocale(input.locale),
      base_version: input.base_version,
    }))
    const [options, document, localization] = parallelize(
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
    const latestList = when(
      "get-cms-locale-saved-version",
      { options },
      ({ options }) => options.drafts
    ).then(() =>
      listCmsVersionsStep({
        collection: request.collection,
        document_id: request.id,
        locale: request.locale,
        latest: true,
        with_snapshot: true,
      })
    )
    const latest = transform(
      { latestList },
      ({ latestList }) => latestList?.versions[0]
    )

    validateCmsBaseVersionStep({
      latest: transform({ latest }, ({ latest }) => pickVersionStamp(latest)),
      base_version: request.base_version,
    })
    validateCmsTranslationsStep({
      collection: request.collection,
      document,
      rows,
      translations: input.translations,
      localization,
      mode: "shape",
    })

    const version = when(
      "record-cms-locale-draft",
      { options },
      ({ options }) => options.drafts
    ).then(() => {
      const draft = prepareCmsTranslationDraftStep({
        collection: request.collection,
        rows,
        live,
        draft: transform({ latest }, ({ latest }) => pickDraftSnapshot(latest)),
        submitted: input.translations,
      })

      return createCmsDocumentVersionWorkflow.runAsStep({
        input: transform(
          { request, latest, draft },
          ({ request, latest, draft }) => ({
            collection: request.collection,
            document_id: request.id,
            locale: request.locale,
            document: draft.translations,
            previous: draft.start,
            previous_draft_fields:
              latest?.status === "draft" ? latest.draft_fields : [],
            status: "draft" as const,
            change_type: "save" as const,
            actor_id: request.actor_id,
          })
        ),
      })
    })

    const written = when(
      "write-cms-locale-live",
      { options },
      ({ options }) => !options.drafts
    ).then(() => {
      const writes = prepareCmsTranslationWritesStep({
        collection: request.collection,
        rows,
        live,
        writes: input.translations,
        locale: request.locale,
      })

      validateCmsHiddenTranslationsStep({
        rows,
        live,
        writes,
        hidden_fields: transform(
          { localization },
          ({ localization }) => localization.hidden_fields
        ),
      })
      batchTranslationsWorkflow.runAsStep({ input: writes })
      clearCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })

      return listCmsTranslationsStep({
        reference_ids: referenceIds,
        locale: request.locale,
      }).config({ name: "list-cms-written-translations" })
    })

    const current = transform(
      { written, live },
      ({ written, live }) => written ?? live
    )
    const shown = prepareCmsTranslationDraftStep({
      collection: request.collection,
      rows,
      live: current,
      draft: transform({ version }, ({ version }) =>
        pickDraftSnapshot(version)
      ),
    }).config({ name: "prepare-cms-shown-translations" })
    const answer = transform(
      { request, shown, version, current },
      ({ request, shown, version, current }) =>
        buildAdminDocumentLocale(request.locale, shown.start, version, current)
    )

    return new WorkflowResponse(answer)
  }
)
