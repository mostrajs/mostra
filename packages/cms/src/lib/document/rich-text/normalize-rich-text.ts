import { getRichTextFormat, type AnyField } from "../../field"

/**
 * Turns a `richtext` value into the document a write and a version keep. The value is a document, the
 * column's JSON or plain text. Nothing and an empty document become `null`, as the column stores them.
 *
 * @param field - The `richtext` field, whose editor reads the value.
 * @param value - The value.
 * @returns The document, or `null`.
 */
export const normalizeRichText = (
  field: AnyField,
  value: unknown
): object | null => {
  const format = getRichTextFormat(field)
  const document = format.parse(value)

  return document && !format.isEmpty(document) ? document : null
}
