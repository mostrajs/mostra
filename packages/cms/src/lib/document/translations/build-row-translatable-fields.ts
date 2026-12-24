import type { ReferenceFields } from "../types/reference-fields"
import type { RowReference } from "../types/row-reference"

/**
 * Keys the names of the translatable fields of each row's model by row id. A row whose model has none
 * gets an empty list.
 *
 * @param rows - The document's rows.
 * @param translatable - The names of the translatable fields per model reference.
 * @returns The names per row id.
 */
export const buildRowTranslatableFields = (
  rows: RowReference[],
  translatable: ReferenceFields
): Record<string, string[]> =>
  Object.fromEntries(
    rows.map(({ id, reference }) => [id, translatable[reference] ?? []])
  )
