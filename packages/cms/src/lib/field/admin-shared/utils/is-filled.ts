import type { AnyField } from "../types/field"
import { isEmptyDocument } from "./is-empty-document"

/**
 * Tells whether a value counts as filled in for a required field.
 *
 * @param field - The field.
 * @param value - The submitted or the stored value.
 * @returns Whether it is neither missing, null, an empty text, an empty list nor, for a `richtext`
 * field, a document its editor counts as empty.
 */
export const isFilled = (field: AnyField, value: unknown): boolean =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  !(Array.isArray(value) && value.length === 0) &&
  !isEmptyDocument(field, value)
