import type { AnyField } from "../admin-shared/types/field"

/**
 * Tells whether a field's column is an array: a `text_list`, or a `multiple` media field or combobox.
 * A `multiple` relationship holds its ids through a `manyToMany`, which is no column.
 *
 * @param field - The field.
 * @returns Whether its column holds a list of values.
 */
export const isArrayColumnField = ({ kind, multiple }: AnyField): boolean =>
  kind === "text_list" || (multiple === true && kind !== "relationship")
