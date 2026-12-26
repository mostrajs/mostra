import type { AnyField } from "../types/field"

/**
 * Tells whether a value is a document that a `richtext` field's editor counts as empty.
 *
 * @param field - The field, of any kind.
 * @param value - The value.
 * @returns Whether it is. False for a field without a `format`: one of another kind, or one whose editor the
 * Admin does not have.
 */
export const isEmptyDocument = (
  { format }: AnyField,
  value: unknown
): boolean =>
  format !== undefined &&
  format.isDocument(value) &&
  format.isEmpty(value as object)
