import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { LiveTranslations } from "../../../lib/document"

export type ListCmsTranslationsInput = {
  /** The ids of the rows: the document and its blocks. */
  reference_ids: string[]
  /** The language, as Medusa spells it. */
  locale: string
}

type TranslationRow = {
  id: string
  reference_id: string
  translations: Record<string, unknown> | null
}

/**
 * Reads the live translations of a set of rows in one language through Query, keyed by row id, each with
 * its record's id, which a write updates and deletes by. The values are text, as the store serves them.
 * Medusa leaves out a field its translation settings do not list, and every field of a model turned off
 * there. A row with no translation has no key.
 */
export const listCmsTranslationsStep = createStep(
  "list-cms-translations",
  async (input: ListCmsTranslationsInput, { container }) => {
    if (!input.reference_ids.length) {
      return new StepResponse<LiveTranslations>({})
    }

    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph({
        entity: "translation",
        fields: ["id", "reference_id", "translations"],
        filters: {
          reference_id: input.reference_ids,
          locale_code: input.locale,
        },
      })
    const translations = Object.fromEntries(
      (data as TranslationRow[]).map((row) => [
        row.reference_id,
        { id: row.id, translations: row.translations ?? {} },
      ])
    )

    return new StepResponse<LiveTranslations>(translations)
  }
)
