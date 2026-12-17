import type { RegistryField } from "../../field/types/field"
import { isRichTextField } from "../../field/utils/is-rich-text-field"
import { formatStoredRichText } from "./utils/format-stored-rich-text"

/**
 * Turns submitted values into the columns' values: each `richtext` value into its JSON, the rest as
 * they are.
 *
 * @param fields - The model's fields.
 * @param values - The submitted values, by field name.
 * @returns The columns' values.
 */
export const prepareStoredValues = (
  fields: RegistryField[],
  values: Record<string, unknown>
): Record<string, unknown> => {
  const richTextNames = fields.filter(isRichTextField).map(({ name }) => name)

  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [
      name,
      richTextNames.includes(name) ? formatStoredRichText(value) : value,
    ])
  )
}
