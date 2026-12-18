import { normalizeEmptyValue } from "./normalize-empty-value"

/**
 * Tells whether a value is empty: missing, `null`, an empty text or an empty list. A rich text without text
 * is not, as only its field's kind tells what it is.
 *
 * @param value - The value.
 * @returns Whether it is empty.
 */
export const isEmptyValue = (value: unknown): boolean =>
  (normalizeEmptyValue(value) ?? null) === null
