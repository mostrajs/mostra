import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildTranslationBatch,
  type DocumentTranslations,
  type LiveTranslations,
  buildRowModels,
  type RowReference,
  type TranslationBatch,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsTranslationBatchInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The translations to put live, keyed by row id, then by field; an empty value clears the field. */
  translations: DocumentTranslations
  /** The language, as Medusa spells it. */
  locale: string
}

/**
 * Decides the batch of `batchTranslationsWorkflow` that puts translations into a language's live ones,
 * by field over what is live, as `buildTranslationBatch` describes.
 */
export const prepareCmsTranslationBatchStep = createStep(
  "prepare-cms-translation-batch",
  async (input: PrepareCmsTranslationBatchInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const rowModels = buildRowModels(registry, collection, input.rows)
    const translationBatch = buildTranslationBatch({
      rowReferences: input.rows,
      rowModels,
      live: input.live,
      translations: input.translations,
      locale: input.locale,
    })

    return new StepResponse<TranslationBatch>(translationBatch)
  }
)
