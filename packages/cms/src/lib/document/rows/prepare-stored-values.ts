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
  const storedValues = { ...fieldValues }

  for (const field of fields.filter(isRichTextField)) {
    if (field.name in fieldValues) {
      storedValues[field.name] = formatStoredRichText(
        field,
        fieldValues[field.name]
      )
    }
  }

  return storedValues
}
