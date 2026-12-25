import type { AnyField } from "../../../field"
import { normalizeRichText } from "../../rich-text/normalize-rich-text"

/**
 * Turns a `richtext` value into what its column stores: the document's JSON, or `null` for an empty
 * document.
 *
 * @param field - The `richtext` field, whose editor reads the value.
 * @param value - The submitted document, or nothing.
 * @returns The column's value.
 */
export const formatStoredRichText = (
  field: AnyField,
  value: unknown
): string | null => {
  const document = normalizeRichText(field, value)

  return document && JSON.stringify(document)
}
