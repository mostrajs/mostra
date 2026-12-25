import type { DocumentTranslations } from "../admin-shared/types/document-translations"

/**
 * Builds a draft's translations from its start and a save's translations, by row and by field. A row or a
 * field the save leaves out keeps its value, as in a save of the base values.
 *
 * @param start - The draft's start: the latest version's snapshot, or the live translations.
 * @param submitted - The translations the save sends.
 * @returns The draft's translations.
 */
export const buildDraftTranslations = (
  start: DocumentTranslations,
  submitted: DocumentTranslations
): DocumentTranslations => {
  const draft = { ...start }

  for (const [rowId, translatedValues] of Object.entries(submitted)) {
    draft[rowId] = { ...start[rowId], ...translatedValues }
  }

  return draft
}
