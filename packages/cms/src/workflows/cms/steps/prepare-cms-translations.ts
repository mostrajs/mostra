import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  type DocumentTranslations,
  type LiveTranslations,
  buildRowModels,
  buildDraftTranslations,
  normalizeTranslations,
  type RowReference,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsTranslationsInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The snapshot of the language's latest version when it is a draft; `null` when a draft starts. */
  draft_snapshot: DocumentTranslations | null
  /** The translations a save sends; none for a read. */
  submitted_translations?: DocumentTranslations
}

export type CmsPreparedTranslations = {
  /** What a draft starts from: the latest draft, or the live translations. */
  start_translations: DocumentTranslations
  /** The start with the save's translations laid over it; the start itself without a save. */
  translations: DocumentTranslations
}

/**
 * Normalizes a language's translations for the Admin and for a version: the latest draft, or the live
 * translations when the language has none, edits made in Medusa's screen included, with a save's
 * translations laid over them by row and by field. A publish and an unpublish pass no draft snapshot,
 * and take the live translations normalized. A caller without a save reads `translations`, which then
 * equal the start. Both results are normalized, a `richtext` value as its document and an empty value
 * left out, so a version compares them as equals.
 */
export const prepareCmsTranslationsStep = createStep(
  "prepare-cms-translations",
  async (input: PrepareCmsTranslationsInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const rowModels = buildRowModels(registry, collection, input.rows)
    const startTranslations = normalizeTranslations(
      input.draft_snapshot ?? buildLiveValues(input.live),
      rowModels
    )
    const translations = normalizeTranslations(
      buildDraftTranslations(
        startTranslations,
        input.submitted_translations ?? {}
      ),
      rowModels
    )

    return new StepResponse<CmsPreparedTranslations>({
      start_translations: startTranslations,
      translations,
    })
  }
)

/**
 * Builds the values of the live translations, keyed by row id.
 *
 * @param live - The live translations, each with its record's id.
 * @returns The values alone.
 */
const buildLiveValues = (live: LiveTranslations): DocumentTranslations =>
  Object.fromEntries(
    Object.entries(live).map(([rowId, { translations }]) => [
      rowId,
      translations,
    ])
  )
