import { normalizeLocale } from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  type DocumentTranslations,
  DocumentSchemaMode,
} from "../../../lib/document"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsTranslationsStep } from "../steps/prepare-cms-translations"
import { prepareCmsTranslationBatchStep } from "../steps/prepare-cms-translation-batch"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsTranslationsStep } from "../steps/validate-cms-translations"
import type { AdminDocumentLocale } from "../types/admin-document"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { findDraftSnapshot } from "../utils/find-draft-snapshot"
import { listDraftFields } from "../utils/list-draft-fields"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { writeCmsTranslationsWorkflow } from "./write-cms-translations"
import { DocumentStatus } from "../../../lib/collection"
import { DocumentUpdateAction } from "../../../lib/document"

export type UpdateCmsDocumentLocaleWorkflowInput = {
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
 * and by field. Without drafts, the fields the save sends go live at once, over the live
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
 *   7. when("get-cms-locale-saved-version"), with drafts: findCmsLatestVersionStep - reads the language's
 *      latest version with its snapshot
 *   8. validateCmsBaseVersionStep - refuses a save from a version of the language that is no longer the
 *      latest
 *   9. validateCmsTranslationsStep - refuses a row that is not the document's, a field that cannot be
 *      translated, a value its field or the host's rules of a save refuse, and a translation of an empty
 *      original
 *   10. when("record-cms-locale-draft"), with drafts: prepareCmsTranslationsStep, which lays the save
 *       over the draft's start -> createCmsDocumentVersionWorkflow, which records the draft version. The
 *       answer shows the draft as recorded
 *   11. when("write-cms-locale-live"), without drafts: prepareCmsTranslationBatchStep, which decides the
 *       batch over the live translations -> writeCmsTranslationsWorkflow, which refuses a batch that
 *       would erase values Medusa's settings hide, writes it and clears the cached reads in every
 *       language -> listCmsTranslationsStep, which reads them back -> prepareCmsTranslationsStep, which
 *       normalizes them for the answer
 *
 * Steps 1 to 3 run at once in one parallelize(). The rest run one after another: each check runs before
 * the reads and the writes it guards, so a refused save reads nothing more, and the version is read in a
 * when(), which a parallelize() does not take.
 *
 * During compensation the version workflow removes its version, and `writeCmsTranslationsWorkflow`
 * undoes its writes.
 */
export const updateCmsDocumentLocaleWorkflow = createWorkflow(
  "update-cms-document-locale",
  (input: UpdateCmsDocumentLocaleWorkflowInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its body.
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      actor_id: input.actor_id,
      locale: normalizeLocale(input.locale),
      base_version: input.base_version,
    }))
    const translations = transform({ input }, ({ input }) => input.translations)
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
      "get-cms-locale-saved-version",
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

    validateCmsBaseVersionStep({
      latest_version: transform({ latestVersion }, ({ latestVersion }) =>
        pickVersionStamp(latestVersion)
      ),
      base_version: request.base_version,
    })
    validateCmsTranslationsStep({
      collection: request.collection,
      document,
      rows,
      translations,
      localization,
      mode: DocumentSchemaMode.SHAPE,
    })

    const draftAnswer = when(
      "record-cms-locale-draft",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() => {
      const preparedTranslations = prepareCmsTranslationsStep({
        collection: request.collection,
        rows,
        live,
        draft_snapshot: transform({ latestVersion }, ({ latestVersion }) =>
          findDraftSnapshot(latestVersion)
        ),
        submitted_translations: translations,
      })
      const version = createCmsDocumentVersionWorkflow.runAsStep({
        input: transform(
          { request, latestVersion, preparedTranslations },
          ({ request, latestVersion, preparedTranslations }) => ({
            collection: request.collection,
            document_id: request.id,
            locale: request.locale,
            document: preparedTranslations.translations,
            previous: preparedTranslations.start_translations,
            previous_draft_fields: listDraftFields(latestVersion),
            status: DocumentStatus.DRAFT,
            change_type: DocumentUpdateAction.SAVE as const,
            actor_id: request.actor_id,
          })
        ),
      })

      return transform(
        { request, preparedTranslations, version, live },
        ({ request, preparedTranslations, version, live }) =>
          buildAdminDocumentLocale(
            request.locale,
            preparedTranslations.translations,
            version,
            live
          )
      )
    })

    const liveAnswer = when(
      "write-cms-locale-live",
      { collectionFlags },
      ({ collectionFlags }) => !collectionFlags.drafts
    ).then(() => {
      const translationBatch = prepareCmsTranslationBatchStep({
        collection: request.collection,
        rows,
        live,
        translations,
        locale: request.locale,
      })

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

      const liveAfterWrite = listCmsTranslationsStep({
        reference_ids: referenceIds,
        locale: request.locale,
      }).config({ name: "list-cms-written-translations" })
      const writtenTranslations = prepareCmsTranslationsStep({
        collection: request.collection,
        rows,
        live: liveAfterWrite,
        draft_snapshot: null,
      }).config({ name: "prepare-cms-written-translations" })

      return transform(
        { request, writtenTranslations, liveAfterWrite },
        ({ request, writtenTranslations, liveAfterWrite }) =>
          buildAdminDocumentLocale(
            request.locale,
            writtenTranslations.translations,
            undefined,
            liveAfterWrite
          )
      )
    })

    // One of the two branches always runs, as a collection has drafts or has none.
    const adminDocumentLocale = transform(
      { draftAnswer, liveAnswer },
      ({ draftAnswer, liveAnswer }) =>
        (draftAnswer ?? liveAnswer) as AdminDocumentLocale
    )

    return new WorkflowResponse(adminDocumentLocale)
  }
)
