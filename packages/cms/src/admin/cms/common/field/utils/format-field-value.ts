import type { AnyField } from "../../../../../lib/field/admin-shared"
import { isEmptyValue } from "./is-empty-value"
import { FieldType } from "../../../../../lib/config/admin-shared"

/** What an empty value shows. */
export const EMPTY_FIELD_VALUE = "—"

/** How the values the Admin words in the editor's language are written. */
export type FieldValueFormatters = {
  date: (value: string) => string
  boolean: (value: boolean) => string
}

/**
 * Writes a stored value as text by its field's kind: a date and a boolean through the formatters, rich
 * text as its first line of text, a list joined with commas, and any other value through `String`. An empty
 * value is a dash. So are an empty list, rich text without text, and rich text whose editor the Admin does not
 * have.
 *
 * @param value - The stored value.
 * @param field - The field the value belongs to.
 * @param formatters - How a date and a boolean are written.
 * @returns The value as text.
 */
export const formatFieldValue = (
  value: unknown,
  field: AnyField,
  formatters: FieldValueFormatters
): string => {
  if (isEmptyValue(value)) {
    return EMPTY_FIELD_VALUE
  }

  if (field.kind === FieldType.DATE) {
    return formatters.date(value as string)
  }

  if (field.kind === FieldType.RICHTEXT) {
    const line = field.format
      ?.formatPlainText(value as object)
      .split("\n")
      .find((text) => text.trim())

    return line ?? EMPTY_FIELD_VALUE
  }

  if (typeof value === "boolean") {
    return formatters.boolean(value)
  }

  if (Array.isArray(value)) {
    return value.map((element) => String(element)).join(", ")
  }

  return String(value)
}
