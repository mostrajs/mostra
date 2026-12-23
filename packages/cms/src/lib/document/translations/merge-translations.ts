import type { DocumentTranslations } from "../types/document-translations"

/**
 * Lays a save's translations over the start of a draft, by row and by field. A row or a field the save
 * leaves out keeps its value, as in a save of the base values.
 *
 * @param start - The draft's start: the latest version's snapshot, or the live translations.
 * @param submitted - The translations the save sends.
 * @returns The draft's translations.
 */
export const mergeTranslations = (
  start: DocumentTranslations,
  submitted: DocumentTranslations
): DocumentTranslations => {
  const merged = { ...start }

  for (const [rowId, values] of Object.entries(submitted)) {
    merged[rowId] = { ...start[rowId], ...values }
  }

  return merged
}
