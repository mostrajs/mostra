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
 * @param allowed - The fields each row of the document may translate, keyed by row id.
 * @returns The changes, keyed by row id, then by field.
 */
export const pickDraftChanges = (
  snapshot: DocumentTranslations,
  draftFields: string[],
  allowed: Record<string, string[]>
): DocumentTranslations => {
  const changes: DocumentTranslations = {}

  for (const name of draftFields) {
    const [rowId, field] = parseDraftField(name)

    if (allowed[rowId]?.includes(field)) {
      changes[rowId] = {
        ...changes[rowId],
        [field]: snapshot[rowId]?.[field] ?? null,
      }
    }
  }

  return changes
}
