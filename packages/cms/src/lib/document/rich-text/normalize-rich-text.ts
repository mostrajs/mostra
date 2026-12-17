import { isDocumentEmpty } from "../../../shared/rich-text/utils/is-document-empty"
import { parseDocument } from "../../../shared/rich-text/utils/parse-document"
import type { RichTextDocument } from "../../../shared/rich-text/types/document"

/**
 * Turns a `richtext` value - a document, the column's JSON or plain text - into the document a write
 * and a version keep, or `null` for nothing or a document without text, as the column stores it.
 *
 * @param value - The value.
 * @returns The document, or `null`.
 */
export const normalizeRichText = (value: unknown): RichTextDocument | null => {
  const document = parseDocument(value)

  return document && !isDocumentEmpty(document) ? document : null
}
