import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import { parseDraftField } from "./utils/draft-field"

/**
 * Picks a draft's changes, the values it puts over the live translations: the fields its `draft_fields` name, each
 * from its snapshot. A field the snapshot does not hold is empty, so its live translation is
 * cleared. A row the allowed fields do not list, no longer the document's, and a field they do not list,
 * no longer translatable, are left out.
 *
 * @param snapshot - The draft's translations, keyed by row id.
 * @param draftFields - The fields the draft changed, as `<row id>.<field>`.
 * @param rowTranslatableFields - The fields each row of the document may translate, keyed by row id.
 * @returns The changes, keyed by row id, then by field.
 */
export const pickDraftChanges = (
  snapshot: DocumentTranslations,
  draftFields: string[],
  rowTranslatableFields: Record<string, string[]>
): DocumentTranslations => {
  const changes: DocumentTranslations = {}

  for (const draftField of draftFields) {
    const [rowId, fieldName] = parseDraftField(draftField)

    if (rowTranslatableFields[rowId]?.includes(fieldName)) {
      changes[rowId] = {
        ...changes[rowId],
        [fieldName]: snapshot[rowId]?.[fieldName] ?? null,
      }
    }
  }

  return changes
}
