import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  type DocumentTranslations,
  type LiveTranslations,
  mapRowFields,
  mergeTranslations,
  normalizeTranslations,
  type RowReference,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

export type PrepareCmsTranslationDraftInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The snapshot of the language's latest version when it is a draft; `null` when a draft starts. */
  draft: DocumentTranslations | null
  /** The translations a save sends; none for a read. */
  submitted?: DocumentTranslations
}

export type CmsTranslationDraft = {
  /** What the draft starts from: its latest draft, or the live translations. */
  start: DocumentTranslations
  /** The start with the save's translations laid over it. */
  translations: DocumentTranslations
}

/**
 * Builds a language's draft for the Admin and for its next version. It starts from the latest draft, or
 * from the live translations when the language has none, edits made in Medusa's screen included (T8).
 * A save's translations are laid over it by row and by field. Both are normalized, a `richtext` value as
 * its document and an empty value left out, so the version compares them as equals.
 */
export const prepareCmsTranslationDraftStep = createStep(
  "prepare-cms-translation-draft",
  async (input: PrepareCmsTranslationDraftInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const rowFields = mapRowFields(registry, collection, input.rows)
    const start = normalizeTranslations(
      input.draft ?? listLiveValues(input.live),
      rowFields
    )
    const translations = normalizeTranslations(
      mergeTranslations(start, input.submitted ?? {}),
      rowFields
    )

    return new StepResponse<CmsTranslationDraft>({ start, translations })
  }
)

/**
 * Picks the values of the live translations, keyed by row id.
 *
 * @param live - The live translations, each with its record's id.
 * @returns The values alone.
 */
const listLiveValues = (live: LiveTranslations): DocumentTranslations =>
  Object.fromEntries(
    Object.entries(live).map(([rowId, { translations }]) => [
      rowId,
      translations,
    ])
  )
