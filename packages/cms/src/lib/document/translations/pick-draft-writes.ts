import type { DocumentTranslations } from "../admin-shared/types/document-translations"

/**
 * Picks the values a draft writes over the live translations: the fields its `draft_fields` name, each
 * from its snapshot. A field the snapshot does not hold is empty, so its live translation is
 * cleared. A row the allowed fields do not list, no longer the document's, and a field they do not list,
 * no longer translatable, are left out.
 *
 * @param snapshot - The draft's translations, keyed by row id.
 * @param draftFields - The fields the draft changed, as `<row id>.<field>`.
 * @param allowed - The fields each row of the document may translate, keyed by row id.
 * @returns The values to write, keyed by row id, then by field.
 */
export const pickDraftWrites = (
  snapshot: DocumentTranslations,
  draftFields: string[],
  allowed: Record<string, string[]>
): DocumentTranslations => {
  const writes: DocumentTranslations = {}

  for (const name of draftFields) {
    const [rowId, field] = splitFieldName(name)

    if (allowed[rowId]?.includes(field)) {
      writes[rowId] = {
        ...writes[rowId],
        [field]: snapshot[rowId]?.[field] ?? null,
      }
    }
  }

  return writes
}

/**
 * Splits a draft field's name into its row id and its field. A row id holds no dot.
 *
 * @param name - The name, as `<row id>.<field>`.
 * @returns The row id and the field.
 */
const splitFieldName = (name: string): [string, string] => {
  const dot = name.indexOf(".")

  return [name.slice(0, dot), name.slice(dot + 1)]
}
