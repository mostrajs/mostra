import { isDocument } from "../../../../shared/rich-text/utils/is-document"
import { isDocumentEmpty } from "../../../../shared/rich-text/utils/is-document-empty"
import type { AnyField } from "../types/field"
import { isRichTextField } from "./is-rich-text-field"

/**
 * Tells whether a value counts as filled in for a required field.
 *
 * @param field - The field.
 * @param value - The submitted or the stored value.
 * @returns Whether it is neither missing, null, an empty text, an empty list nor, for a `richtext`
 * field, a document without text.
 */
export const isFilled = (field: AnyField, value: unknown): boolean =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  !(Array.isArray(value) && value.length === 0) &&
  !(isRichTextField(field) && isDocument(value) && isDocumentEmpty(value))
