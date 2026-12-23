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
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsHiddenTranslationsStep } from "../steps/validate-cms-hidden-translations"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsLocaleUnpublishStep } from "../steps/validate-cms-locale-unpublish"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"

export type UnpublishCmsDocumentLocaleInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who unpublishes the language. */
  actor_id: string
  /** The language, in any case, such as `de-de`. */
  locale: string
  /** The number of the language's version the editor's form showed; `null` for a language without versions. */
  base_version?: number | null
}

/**
 * Takes a language of a document off the store, and returns the language's state.
 *
 * Every live translation of the document's rows in the language is deleted, so the store answers the base
 * values. Nothing is lost: a draft version keeps the translations as read just before, edits made in
 * Medusa's screen included, with the fields a waiting draft changed laid over them. So the version holds
 * what **Publish** of the draft would have written, and it names every field it holds, as nothing of the
 * language is live any more. The document stays in the store in its other languages.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. getCmsDocumentStep - reads the stored document with its blocks, or throws `NOT_FOUND`
 *   3. getCmsLocalizationStep - reads the base language, the store's locales and Medusa's translation
 *      settings
 *   4. listCmsVersionsStep - reads the language's latest version with its snapshot
 *   5. validateCmsLocaleStep - refuses the base language, a locale outside the store, and a collection
 *      with no translatable field
 *   6. validateCmsBaseVersionStep - refuses an unpublish from a version that is no longer the latest
 *   7. prepareCmsDocumentRowsStep - lists the document's rows, the document and its blocks at any depth
 *   8. listCmsTranslationsStep - reads the live translations of the rows in the language
 *   9. validateCmsLocaleUnpublishStep - refuses a language with nothing live
 *   10. prepareCmsDraftChangesStep - picks the fields a waiting draft changed
 *   11. prepareCmsTranslationsStep - lays them over the live translations
 *   12. validateCmsHiddenTranslationsStep - refuses the deletes when they would erase values Medusa's
 *       settings hide
 *   13. batchTranslationsWorkflow - deletes the live translations
 *   14. clearCmsCacheStep - clears the cached reads in every language
 *   15. createCmsDocumentVersionWorkflow - records a draft version, an `unpublish`
 *
 * Steps 2 to 4 run at once in one parallelize(), and so do steps 8 and 9. The checks run one after
 * another, before the reads and the writes they guard, so a refused unpublish reads nothing more and
 * always gets the same answer.
 *
 * During compensation `batchTranslationsWorkflow` restores what it deleted and the version workflow
 * removes its version.
 */
export const unpublishCmsDocumentLocaleWorkflow = createWorkflow(
  "unpublish-cms-document-locale",
  (input: UnpublishCmsDocumentLocaleInput) => {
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

    validateCmsBaseVersionStep({
      latest: transform({ latest }, ({ latest }) => pickVersionStamp(latest)),
      base_version: request.base_version,
    })

    const rows = prepareCmsDocumentRowsStep({
      collection: request.collection,
      document,
    })
    const [live, draftChanges] = parallelize(
      listCmsTranslationsStep({
        reference_ids: transform({ rows }, ({ rows }) =>
          rows.map(({ id }) => id)
        ),
        locale: request.locale,
      }),
      prepareCmsDraftChangesStep({
        collection: request.collection,
        rows,
        latest,
        localization,
      })
    )

    validateCmsLocaleUnpublishStep({ locale: request.locale, live })

    const kept = prepareCmsTranslationsStep({
      collection: request.collection,
      rows,
      live,
      draft: null,
      submitted: draftChanges,
    })

    const deletes = transform({ live }, ({ live }) => ({
      create: [],
      update: [],
      delete: Object.values(live).map(({ id }) => id),
    }))

    validateCmsHiddenTranslationsStep({
      rows,
      live,
      batch: deletes,
      hidden_fields: transform(
        { localization },
        ({ localization }) => localization.hidden_fields
      ),
    })
    batchTranslationsWorkflow.runAsStep({ input: deletes })
    clearCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })

    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform({ request, kept }, ({ request, kept }) => ({
        collection: request.collection,
        document_id: request.id,
        locale: request.locale,
        document: kept.translations,
        previous: {},
        status: "draft" as const,
        change_type: "unpublish" as const,
        actor_id: request.actor_id,
      })),
    })
    const answer = transform(
      { request, kept, version },
      ({ request, kept, version }) =>
        buildAdminDocumentLocale(request.locale, kept.translations, version, {})
    )

    return new WorkflowResponse(answer)
  }
)
