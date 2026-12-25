import type { FieldOption } from "../../../../../lib/config/admin-shared"
import { EMPTY_FIELD_VALUE } from "../../field/utils/format-field-value"

/**
 * Writes a select's or a combobox's stored value by its options' labels, as the field's input shows it:
 * several values joined with commas, a value no option has as it is stored, and an empty value as a
 * dash.
 *
 * @param value - The stored value: a text, or a list for a field of several values.
 * @param options - The field's options.
 * @returns The labels as text.
 */
export const formatOptionLabels = (
  value: unknown,
  options: FieldOption<string>[]
): string => {
  const storedValues = (Array.isArray(value) ? value : [value]).filter(
    (held): held is string => typeof held === "string" && held !== ""
  )

  if (!storedValues.length) {
    return EMPTY_FIELD_VALUE
  }

  return storedValues
    .map(
      (held) => options.find((option) => option.value === held)?.label ?? held
    )
    .join(", ")
}
