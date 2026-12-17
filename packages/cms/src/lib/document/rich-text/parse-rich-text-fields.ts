import { parseDocument } from "../../../shared/rich-text/utils/parse-document"
import type { RegistryField } from "../../field/types/field"

/**
 * Parses the `richtext` values of a document or a block. A field it does not have is left out.
 *
 * @param holder - The document or the block.
 * @param fields - Its `richtext` fields.
 * @returns A copy with each value a document, or `null`, and every other key as it was.
 */
export const parseRichTextFields = (
  holder: Record<string, unknown>,
  fields: RegistryField[]
): Record<string, unknown> => ({
  ...holder,
  ...Object.fromEntries(
    fields
      .filter(({ name }) => name in holder)
      .map(({ name }) => [name, parseDocument(holder[name])])
  ),
})
