import type { RichTextFormat } from "@mostrajs/cms"
import type { RichTextDocument } from "./types/document"
import type { RichTextSettings } from "./types/settings"
import { formatPlainText } from "./utils/format-plain-text"
import { isDocument } from "./utils/is-document"
import { isDocumentEmpty } from "./utils/is-document-empty"
import { parseDocument } from "./utils/parse-document"
import { validateDocument } from "./validate/validate-document"

/** How the CMS reads and checks Lexical's documents, by the same functions on the server and in the Admin. */
export const lexicalFormat: RichTextFormat<RichTextSettings> = {
  parse: parseDocument,
  isDocument,
  /**
   * Tells whether a document has no text.
   *
   * @param document - The document.
   * @returns Whether it is empty.
   */
  isEmpty(document: RichTextDocument) {
    return isDocumentEmpty(document)
  },
  /**
   * Finds the first rule a document breaks.
   *
   * @param document - The document, or any value sent as one.
   * @param settings - The field's features.
   * @returns The message, or `undefined` for a document the field takes.
   */
  findError(document, settings) {
    return validateDocument(document, settings)[0]?.message
  },
  /**
   * Writes a document's text without its formatting.
   *
   * @param document - The document.
   * @returns The text, one line per block.
   */
  formatPlainText(document: RichTextDocument) {
    return formatPlainText(document)
  },
}
