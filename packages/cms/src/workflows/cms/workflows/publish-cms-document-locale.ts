import { normalizeLocale } from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsLocalizationStep } from "../steps/get-cms-localization"
import { listCmsTranslationsStep } from "../steps/list-cms-translations"
import { prepareCmsDocumentRowsStep } from "../steps/prepare-cms-document-rows"
import { prepareCmsDraftChangesStep } from "../steps/prepare-cms-draft-changes"
import { prepareCmsTranslationsStep } from "../steps/prepare-cms-translations"
import { prepareCmsTranslationBatchStep } from "../steps/prepare-cms-translation-batch"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { validateCmsLocalePublishStep } from "../steps/validate-cms-locale-publish"
import { validateCmsLocaleStep } from "../steps/validate-cms-locale"
import { validateCmsTranslationsStep } from "../steps/validate-cms-translations"
import { buildAdminDocumentLocale } from "../utils/build-admin-document-locale"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { writeCmsTranslationsWorkflow } from "./write-cms-translations"
import { DocumentStatus } from "../../../lib/collection"
import { DocumentUpdateAction, DocumentSchemaMode } from "../../../lib/document"

export type PublishCmsDocumentLocaleWorkflowInput = {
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
 * The fields the draft changed since it began go to the Translation module, each with the draft's
 * value. Every other field keeps its live value, an edit made in Medusa's screen included. A row that is
 * no longer the document's and a field that can no longer be translated are left out. The translations as
 * written become the language's published version, and the next save starts a new draft.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. getCmsDocumentStep - reads the stored document with its blocks, or throws `NOT_FOUND`
 *   3. getCmsLocalizationStep - reads the base language, the store's locales and Medusa's translation
 *      settings
 *   4. findCmsLatestVersionStep - reads the language's latest version with its snapshot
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
 *   13. writeCmsTranslationsWorkflow - refuses a batch that would erase values Medusa's settings hide,
 *       writes it and clears the cached reads in every language
 *   14. listCmsTranslationsStep - reads the translations back
 *   15. prepareCmsTranslationsStep - normalizes them, a `richtext` value as its document
 *   16. createCmsDocumentVersionWorkflow - records them as a published version, a `publish`
 *
 * Steps 2 to 4 run at once in one parallelize(), and so do steps 9 and 10. The checks run one after
 * another, before the reads and the writes they guard, so a refused publish reads nothing more and always
 * gets the same answer.
 *
 * During compensation `writeCmsTranslationsWorkflow` undoes its writes and the version workflow removes
 * its version.
 */
export const publishCmsDocumentLocaleWorkflow = createWorkflow(
  "publish-cms-document-locale",
  (input: PublishCmsDocumentLocaleWorkflowInput) => {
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

    // The checks read no snapshot, so they share one copy of the version without it.
    const latestStamp = transform({ latestVersion }, ({ latestVersion }) =>
      pickVersionStamp(latestVersion)
    )

    validateCmsBaseVersionStep({
      latest_version: latestStamp,
      base_version: request.base_version,
    })
    validateCmsLocalePublishStep({
      locale: request.locale,
      latest_version: latestStamp,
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

    validateCmsTranslationsStep({
      collection: request.collection,
      document,
      rows,
      translations: draftChanges,
      localization,
      mode: DocumentSchemaMode.PUBLISH,
    })

    const translationBatch = prepareCmsTranslationBatchStep({
      collection: request.collection,
      rows,
      live,
      translations: draftChanges,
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
    }).config({ name: "list-cms-published-translations" })
    const publishedTranslations = prepareCmsTranslationsStep({
      collection: request.collection,
      rows,
      live: liveAfterWrite,
      draft_snapshot: null,
    })
    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform(
        { request, latestVersion, publishedTranslations },
        ({ request, latestVersion, publishedTranslations }) => ({
          collection: request.collection,
          document_id: request.id,
          locale: request.locale,
          document: publishedTranslations.translations,
          previous: latestVersion?.snapshot ?? null,
          status: DocumentStatus.PUBLISHED,
          change_type: DocumentUpdateAction.PUBLISH as const,
          actor_id: request.actor_id,
        })
      ),
    })
    const adminDocumentLocale = transform(
      { request, publishedTranslations, version, liveAfterWrite },
      ({ request, publishedTranslations, version, liveAfterWrite }) =>
        buildAdminDocumentLocale(
          request.locale,
          publishedTranslations.translations,
          version,
          liveAfterWrite
        )
    )

    return new WorkflowResponse(adminDocumentLocale)
  }
)
