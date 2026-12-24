import type { RegistryField } from "../../field"
import { normalizeFieldValue } from "../rich-text/normalize-field-value"
import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import type { RowModel } from "../types/row-model"
import { isEmptyTranslation } from "./utils/is-empty-translation"

/**
 * Turns a language's translations into what a body, an answer and a version hold: a `richtext` value as
 * its document, whether it was sent as one or stored as its JSON. An empty value, a field its row's model
 * does not have and a row that is not the document's are left out, so an empty field and a missing one
 * compare equal.
 *
 * @param translations - The translations, keyed by row id.
 * @param rowModels - The model of each row, keyed by row id.
 * @returns The translations, each row with at least one value.
 */
export const normalizeTranslations = (
  translations: DocumentTranslations,
  rowModels: Record<string, RowModel>
): DocumentTranslations =>
  Object.fromEntries(
    Object.entries(translations)
      .filter(([rowId]) => rowModels[rowId])
      .map(([rowId, translatedValues]) => [
        rowId,
        normalizeRowValues(translatedValues, rowModels[rowId].fields),
      ])
      .filter(([, translatedValues]) => Object.keys(translatedValues).length)
  )

/**
 * Normalizes the translated values of one row.
 *
 * @param translatedValues - The row's values.
 * @param fields - The fields of its model.
 * @returns The values that are not empty.
 */
const normalizeRowValues = (
  translatedValues: Record<string, unknown>,
  fields: RegistryField[]
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in translatedValues)
      .map((field) => [
        field.name,
        normalizeFieldValue(field, translatedValues[field.name]),
      ])
      .filter(([, value]) => !isEmptyTranslation(value))
  )
