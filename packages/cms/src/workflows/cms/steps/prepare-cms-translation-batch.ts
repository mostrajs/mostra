import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildTranslationWrites,
  type DocumentTranslations,
  type LiveTranslations,
  buildRowFields,
  type RowReference,
  type TranslationWrites,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsTranslationWritesInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The values to write, keyed by row id, then by field; an empty value clears the field. */
  writes: DocumentTranslations
  /** The language, as Medusa spells it. */
  locale: string
}

/**
 * Decides the writes of `batchTranslationsWorkflow` that put values into a language's live translations,
 * by field over what is live, as `buildTranslationWrites` describes.
 */
export const prepareCmsTranslationWritesStep = createStep(
  "prepare-cms-translation-writes",
  async (input: PrepareCmsTranslationWritesInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const writes = buildTranslationWrites({
      rows: input.rows,
      rowFields: buildRowFields(registry, collection, input.rows),
      live: input.live,
      writes: input.writes,
      locale: input.locale,
    })

    return new StepResponse<TranslationWrites>(writes)
  }
)
