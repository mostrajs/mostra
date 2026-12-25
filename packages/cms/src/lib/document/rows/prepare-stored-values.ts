import { type RegistryField, isRichTextField } from "../../field"
import { formatStoredRichText } from "./utils/format-stored-rich-text"

/**
 * Turns submitted values into the columns' values: each `richtext` value into its JSON, the rest as
 * they are.
 *
 * @param fields - The model's fields.
 * @param fieldValues - The submitted values, by field name.
 * @returns The columns' values.
 */
export const prepareStoredValues = (
  fields: RegistryField[],
  fieldValues: Record<string, unknown>
): Record<string, unknown> => {
  const richTextNames = fields.filter(isRichTextField).map(({ name }) => name)

  return Object.fromEntries(
    Object.entries(fieldValues).map(([name, value]) => [
      name,
      richTextNames.includes(name) ? formatStoredRichText(value) : value,
    ])
  )
}
