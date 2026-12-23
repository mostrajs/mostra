import { isRichTextField, type RegistryField } from "../../field"
import { normalizeRichText } from "../rich-text/normalize-rich-text"
import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import { isEmptyTranslation } from "./utils/is-empty-translation"

/**
 * Turns a language's translations into what a body, an answer and a version hold: a `richtext` value as
 * its document, whether it was sent as one or stored as its JSON. An empty value, a field its row's model
 * does not have and a row that is not the document's are left out, so an empty field and a missing one
 * compare equal.
 *
 * @param translations - The translations, keyed by row id.
 * @param rowFields - The fields of each row's model, keyed by row id.
 * @returns The translations, each row with at least one value.
 */
export const normalizeTranslations = (
  translations: DocumentTranslations,
  rowFields: Record<string, RegistryField[]>
): DocumentTranslations =>
  Object.fromEntries(
    Object.entries(translations)
      .filter(([rowId]) => rowFields[rowId])
      .map(([rowId, values]) => [
        rowId,
        normalizeRowValues(values, rowFields[rowId]),
      ])
      .filter(([, values]) => Object.keys(values).length)
  )

/**
 * Normalizes the translated values of one row.
 *
 * @param values - The row's values.
 * @param fields - The fields of its model.
 * @returns The values that are not empty.
 */
const normalizeRowValues = (
  values: Record<string, unknown>,
  fields: RegistryField[]
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in values)
      .map((field) => [field.name, normalizeValue(field, values[field.name])])
      .filter(([, value]) => !isEmptyTranslation(value))
  )

/**
 * Normalizes one translated value.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns A `richtext` value as its document, or `null` without text; any other value as it was.
 */
const normalizeValue = (field: RegistryField, value: unknown): unknown =>
  isRichTextField(field) ? normalizeRichText(value) : value
