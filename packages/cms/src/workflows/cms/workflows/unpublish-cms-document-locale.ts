import { normalizeLocale } from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type {
  DocumentTranslations,
  LiveTranslations,
} from "../../../lib/document"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsDraftChangesStep } from "../steps/prepare-cms-draft-changes"
import { prepareCmsTranslationsStep } from "../steps/prepare-cms-translations"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsLocaleUnpublishStep } from "../steps/validate-cms-locale-unpublish"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { writeCmsTranslationsWorkflow } from "./write-cms-translations"
import { DocumentStatus } from "../../../lib/collection"
import { DocumentUpdateAction } from "../../../lib/document"

export type UnpublishCmsDocumentLocaleWorkflowInput = {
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
 * The values the language has live once it is off the store: none, so the version compares its
 * translations with nothing and names every field it holds.
 */
const NO_LIVE_VALUES: DocumentTranslations = {}

/** The language's live translations once it is off the store: none, so the adminDocumentLocale shows it unpublished. */
const NO_LIVE_TRANSLATIONS: LiveTranslations = {}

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
 *   4. findCmsLatestVersionStep - reads the language's latest version with its snapshot
 *   5. validateCmsLocaleStep - refuses the base language, a locale outside the store, and a collection
 *      with no translatable field
 *   6. validateCmsBaseVersionStep - refuses an unpublish from a version that is no longer the latest
 *   7. prepareCmsDocumentRowsStep - lists the document's rows, the document and its blocks at any depth
 *   8. listCmsTranslationsStep - reads the live translations of the rows in the language
 *   9. prepareCmsDraftChangesStep - picks the fields a waiting draft changed
 *   10. validateCmsLocaleUnpublishStep - refuses a language with nothing live
 *   11. prepareCmsTranslationsStep - lays the draft's fields over the live translations
 *   12. writeCmsTranslationsWorkflow - refuses the deletes when they would erase values Medusa's settings
 *       hide, deletes the live translations and clears the cached reads in every language
 *   13. createCmsDocumentVersionWorkflow - records a draft version, an `unpublish`
 *
 * Steps 2 to 4 run at once in one parallelize(), and so do steps 8 and 9. The checks run one after
 * another, before the reads and the writes they guard, so a refused unpublish reads nothing more and
 * always gets the same answer.
 *
 * During compensation `writeCmsTranslationsWorkflow` restores what it deleted and the version workflow
 * removes its version.
 */
export const unpublishCmsDocumentLocaleWorkflow = createWorkflow(
  "unpublish-cms-document-locale",
  (input: UnpublishCmsDocumentLocaleWorkflowInput) => {
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      actor_id: input.actor_id,
      locale: normalizeLocale(input.locale),
      base_version: input.base_version,
    }))

    validateCmsDraftsStep({ collection: request.collection })

    const [document, localization, latestVersion] = parallelize(
      getCmsDocumentStep({ collection: request.collection, id: request.id }),
      getCmsLocalizationStep(),
      findCmsLatestVersionStep({
        collection: request.collection,
        document_id: request.id,
        locale: request.locale,
        with_snapshot: true,
      })
    )

    validateCmsLocaleStep({
      collection: request.collection,
      locale: request.locale,
      localization,
    })

    validateCmsBaseVersionStep({
      latest_version: transform({ latestVersion }, ({ latestVersion }) =>
        pickVersionStamp(latestVersion)
      ),
      base_version: request.base_version,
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
        latest_version: latestVersion,
        localization,
      })
    )

    validateCmsLocaleUnpublishStep({ locale: request.locale, live })

    const draftTranslations = prepareCmsTranslationsStep({
      collection: request.collection,
      rows,
      live,
      draft_snapshot: null,
      submitted_translations: draftChanges,
    })

    const translationBatch = transform({ live }, ({ live }) => ({
      create: [],
      update: [],
      delete: Object.values(live).map(({ id }) => id),
    }))

    writeCmsTranslationsWorkflow.runAsStep({
      input: transform(
        { rows, live, translationBatch, localization },
        ({ rows, live, translationBatch, localization }) => ({
          rows,
          live,
          translation_batch: translationBatch,
          hidden_fields: localization.hidden_fields,
        })
      ),
    })

    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform(
        { request, draftTranslations },
        ({ request, draftTranslations }) => ({
          collection: request.collection,
          document_id: request.id,
          locale: request.locale,
          document: draftTranslations.translations,
          previous: NO_LIVE_VALUES,
          status: DocumentStatus.DRAFT,
          change_type: DocumentUpdateAction.UNPUBLISH as const,
          actor_id: request.actor_id,
        })
      ),
    })
    const adminDocumentLocale = transform(
      { request, draftTranslations, version },
      ({ request, draftTranslations, version }) =>
        buildAdminDocumentLocale(
          request.locale,
          draftTranslations.translations,
          version,
          NO_LIVE_TRANSLATIONS
        )
    )

    return new WorkflowResponse(adminDocumentLocale)
  }
)
