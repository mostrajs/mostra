import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import {
  normalizeLocale,
  TRANSLATION_LIST_CACHE_TAG,
} from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearCmsCacheStep } from "../steps/clear-cms-cache"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsDraftChangesStep } from "../steps/prepare-cms-draft-changes"
import { prepareCmsTranslationsStep } from "../steps/prepare-cms-translations"
import { prepareCmsTranslationBatchStep } from "../steps/prepare-cms-translation-batch"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsHiddenTranslationsStep } from "../steps/validate-cms-hidden-translations"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { validateCmsLocalePublishStep } from "../steps/validate-cms-locale-publish"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsTranslationsStep } from "../steps/validate-cms-translations"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"

export type PublishCmsDocumentLocaleInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who publishes the language. */
  actor_id: string
  /** The language, in any case, such as `de-de`. */
  locale: string
  /** The number of the language's version the editor's form showed. */
  base_version?: number | null
}

/**
 * Publishes a language's draft of a document, and returns the language's state.
 *
 * The fields the draft changed since it began go to the Translation module, each with the draft's value
 * Every other field keeps its live value, an edit made in Medusa's screen included. A row that is
 * no longer the document's and a field that can no longer be translated are left out. The translations as
 * written become the language's published version, and the next save starts a new draft.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. getCmsDocumentStep - reads the stored document with its blocks, or throws `NOT_FOUND`
 *   3. getCmsLocalizationStep - reads the base language, the store's locales and Medusa's translation
 *      settings
 *   4. listCmsVersionsStep - reads the language's latest version with its snapshot
 *   5. validateCmsLocaleStep - refuses the base language, a locale outside the store, and a collection
 *      with no translatable field
 *   6. validateCmsBaseVersionStep - refuses a publish from a version that is no longer the latest
 *   7. validateCmsLocalePublishStep - refuses a language with no draft
 *   8. prepareCmsDocumentRowsStep - lists the document's rows, the document and its blocks at any depth
 *   9. listCmsTranslationsStep - reads the live translations of the rows in the language
 *   10. prepareCmsDraftChangesStep - picks the fields the draft changed, for rows and fields that remain, in
 *       one parallelize() with step 9
 *   11. validateCmsTranslationsStep - refuses a value its field or the host's rules of a publish refuse,
 *       and a translation of an empty original
 *   12. prepareCmsTranslationBatchStep - decides the batch over the live translations
 *   13. validateCmsHiddenTranslationsStep - refuses a batch that would erase values Medusa's settings hide
 *   14. batchTranslationsWorkflow - writes them
 *   15. clearCmsCacheStep - clears the cached reads in every language
 *   16. listCmsTranslationsStep - reads the translations back
 *   17. prepareCmsTranslationsStep - normalizes them, a `richtext` value as its document
 *   18. createCmsDocumentVersionWorkflow - records them as a published version, a `publish`
 *
 * Steps 2 to 4 run at once in one parallelize(), and so do steps 9 and 10. The checks run one after
 * another, before the reads and the writes they guard, so a refused publish reads nothing more and always
 * gets the same answer.
 *
 * During compensation `batchTranslationsWorkflow` undoes its writes and the version workflow removes its
 * version.
 */
export const publishCmsDocumentLocaleWorkflow = createWorkflow(
  "publish-cms-document-locale",
  (input: PublishCmsDocumentLocaleInput) => {
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      actor_id: input.actor_id,
      locale: normalizeLocale(input.locale),
      base_version: input.base_version,
    }))

    validateCmsDraftsStep({ collection: request.collection })

    const [document, localization, latestList] = parallelize(
      getCmsDocumentStep({ collection: request.collection, id: request.id }),
      getCmsLocalizationStep(),
      listCmsVersionsStep({
        collection: request.collection,
        document_id: request.id,
        locale: request.locale,
        latest: true,
        with_snapshot: true,
      })
    )

    validateCmsLocaleStep({
      collection: request.collection,
      locale: request.locale,
      localization,
    })

    const latest = transform(
      { latestList },
      ({ latestList }) => latestList.versions[0]
    )
    // The checks read no snapshot, so they share one copy of the version without it.
    const latestStamp = transform({ latest }, ({ latest }) =>
      pickVersionStamp(latest)
    )

    validateCmsBaseVersionStep({
      latest: latestStamp,
      base_version: request.base_version,
    })
    validateCmsLocalePublishStep({
      locale: request.locale,
      latest: latestStamp,
    })

    const rows = prepareCmsDocumentRowsStep({
      collection: request.collection,
      document,
    })
    const referenceIds = transform({ rows }, ({ rows }) =>
      rows.map(({ id }) => id)
    )
    const [live, draftChanges] = parallelize(
      listCmsTranslationsStep({
        reference_ids: referenceIds,
        locale: request.locale,
      }),
      prepareCmsDraftChangesStep({
        collection: request.collection,
        rows,
        latest,
        localization,
      })
    )

    validateCmsTranslationsStep({
      collection: request.collection,
      document,
      rows,
      translations: draftChanges,
      localization,
      mode: "publish",
    })

    const batch = prepareCmsTranslationBatchStep({
      collection: request.collection,
      rows,
      live,
      translations: draftChanges,
      locale: request.locale,
    })

    validateCmsHiddenTranslationsStep({
      rows,
      live,
      batch,
      hidden_fields: transform(
        { localization },
        ({ localization }) => localization.hidden_fields
      ),
    })
    batchTranslationsWorkflow.runAsStep({ input: batch })
    clearCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })

    const written = listCmsTranslationsStep({
      reference_ids: referenceIds,
      locale: request.locale,
    }).config({ name: "list-cms-published-translations" })
    const published = prepareCmsTranslationsStep({
      collection: request.collection,
      rows,
      live: written,
      draft: null,
    })
    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform(
        { request, latest, published },
        ({ request, latest, published }) => ({
          collection: request.collection,
          document_id: request.id,
          locale: request.locale,
          document: published.start,
          previous: latest?.snapshot ?? null,
          status: "published" as const,
          change_type: "publish" as const,
          actor_id: request.actor_id,
        })
      ),
    })
    const answer = transform(
      { request, published, version, written },
      ({ request, published, version, written }) =>
        buildAdminDocumentLocale(
          request.locale,
          published.start,
          version,
          written
        )
    )

    return new WorkflowResponse(answer)
  }
)
