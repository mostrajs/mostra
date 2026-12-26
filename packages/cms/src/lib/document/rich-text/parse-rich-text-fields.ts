import { getRichTextFormat, type RegistryField } from "../../field"

/**
 * Parses the `richtext` values of a document or a block. A field it does not have is left out.
 *
 * @param holder - The document or the block.
 * @param fields - Its `richtext` fields, from the registry.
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
      .map((field) => [
        field.name,
        getRichTextFormat(field).parse(holder[field.name]),
      ])
  ),
})
