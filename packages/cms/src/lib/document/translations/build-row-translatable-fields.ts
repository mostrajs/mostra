import type { ReferenceFields } from "../types/reference-fields"
import type { RowReference } from "../types/row-reference"

/**
 * Keys the names of the translatable fields of each row's model by row id. A row whose model has none
 * gets an empty list.
 *
 * @param rowReferences - The document's rows.
 * @param translatableFields - The names of the translatable fields per model reference.
 * @returns The names per row id.
 */
export const buildRowTranslatableFields = (
  rowReferences: RowReference[],
  translatableFields: ReferenceFields
): Record<string, string[]> =>
  Object.fromEntries(
    rowReferences.map(({ id, reference }) => [
      id,
      translatableFields[reference] ?? [],
    ])
  )
