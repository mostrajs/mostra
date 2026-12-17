import { isDocumentEmpty } from "../../../shared/rich-text/utils/is-document-empty"
import { parseDocument } from "../../../shared/rich-text/utils/parse-document"
import type { RichTextDocument } from "../../../shared/rich-text/types/document"

/**
 * Turns a `richtext` value into the document a write and a version keep. The value is a document, the
 * column's JSON or plain text. Nothing and a document without text become `null`, as the column stores them.
 *
 * @param value - The value.
 * @returns The document, or `null`.
 */
export const normalizeRichText = (value: unknown): RichTextDocument | null => {
  const document = parseDocument(value)

  return document && !isDocumentEmpty(document) ? document : null
}
