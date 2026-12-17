import { normalizeRichText } from "../../rich-text/normalize-rich-text"

/**
 * Turns a `richtext` value into what its column stores: the document's JSON, or `null` for a document
 * without text.
 *
 * @param value - The submitted document, or nothing.
 * @returns The column's value.
 */
export const formatStoredRichText = (value: unknown): string | null => {
  const document = normalizeRichText(value)

  return document && JSON.stringify(document)
}
