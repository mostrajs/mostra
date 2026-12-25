import {
  findDefaultValue,
  type AnyField,
} from "../../../../../lib/field/admin-shared"
import type {
  Media,
  MediaReference,
} from "../../../../../lib/media-provider/admin-shared"
import { FieldType } from "../../../../../lib/config/admin-shared"

/**
 * Normalizes what a read holds for one file, its record or a stored value, to the value its field
 * stores: the record's id or URL.
 *
 * @param value - The record or the stored value.
 * @param reference - What the field stores.
 * @returns The stored value, or an empty text for an empty field.
 */
const normalizeMediaValue = (
  value: unknown,
  reference: MediaReference
): string => {
  if (typeof value === "string") {
    return value
  }

  return value && typeof value === "object"
    ? ((value as Media)[reference] ?? "")
    : ""
}

/**
 * Builds the values the inputs of fields start from. A new document or a new block has no stored values,
 * so each field starts with its default, as the server stores it. Otherwise each field has its stored
 * value, and one stored empty stays empty, whatever its default is.
 *
 * An empty field gets its input's own empty value. It is `null` for a number, a date and a rich text, as an
 * emptied input of these gives it back. A media field gets its record's id or URL, where the read put the
 * record.
 *
 * @param fields - The fields.
 * @param storedValues - The stored values. Left out for a new document or a new block.
 * @returns The inputs' values, by field name.
 */
export const buildFieldDefaults = (
  fields: AnyField[],
  storedValues?: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => {
      const value = storedValues
        ? storedValues[field.name]
        : findDefaultValue(field)

      switch (field.kind) {
        case FieldType.BOOLEAN:
          return [field.name, value ?? false]
        case FieldType.TEXT_LIST:
          return [field.name, value ?? []]
        case FieldType.COMBOBOX:
          return [field.name, field.multiple ? (value ?? []) : (value ?? "")]
        case FieldType.NUMBER:
        case FieldType.RICHTEXT:
          return [field.name, value ?? null]
        case FieldType.DATE:
          return [field.name, value ? new Date(value as string) : null]
        case FieldType.MEDIA:
          return [
            field.name,
            field.multiple
              ? (Array.isArray(value) ? value : []).map((held) =>
                  normalizeMediaValue(held, field.stores!)
                )
              : normalizeMediaValue(value, field.stores!),
          ]
        default:
          return [field.name, value ?? ""]
      }
    })
  )
