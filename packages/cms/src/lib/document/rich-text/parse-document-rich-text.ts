import { mapDocumentBlocks } from "../admin-shared/blocks/map-document-blocks"
import { parseRichTextFields } from "./parse-rich-text-fields"
import type { ReadPlacement } from "../types/read-placement"

/**
 * Turns each `richtext` value of a document and of its blocks, at any depth, into its document. The column's
 * JSON is parsed, plain text becomes one paragraph per line, and a document stays as it is.
 *
 * @param document - The document, with its areas under their names: a row or a version's snapshot.
 * @param placement - Where the collection's documents have `richtext` fields.
 * @returns The copy.
 */
export const parseDocumentRichText = (
  document: Record<string, unknown>,
  placement: ReadPlacement
): Record<string, unknown> =>
  mapDocumentBlocks(
    placement,
    parseRichTextFields(document, placement.richTextFields),
    (block, { type }) => parseRichTextFields(block, type?.richTextFields ?? [])
  )
