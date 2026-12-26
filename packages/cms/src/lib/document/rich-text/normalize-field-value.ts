import { isRichTextField, type AnyField } from "../../field"
import { normalizeRichText } from "./normalize-rich-text"

/**
 * Brings a field's value to the form a write and a version keep: a `richtext` value to its document, as
 * `normalizeRichText` does, and any other value as it was.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns A `richtext` value as its document, or `null` for an empty one; any other value as it was.
 */
export const normalizeFieldValue = (
  field: AnyField,
  value: unknown
): unknown => (isRichTextField(field) ? normalizeRichText(field, value) : value)
