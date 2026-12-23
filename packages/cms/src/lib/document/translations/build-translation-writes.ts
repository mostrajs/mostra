import type {
  CreateTranslationDTO,
  UpdateTranslationDTO,
} from "@medusajs/framework/types"
import { deepEqualObj } from "@medusajs/framework/utils"
import { isRichTextField, type RegistryField } from "../../field"
import { formatStoredRichText } from "../rows/utils/format-stored-rich-text"
import type { DocumentTranslations } from "../types/document-translations"
import type { LiveTranslations } from "../types/live-translation"
import type { RowReference } from "../types/row-reference"
import { isEmptyTranslation } from "./utils/is-empty-translation"

export type TranslationWritesInput = {
  /** The document's rows. */
  rows: RowReference[]
  /** The fields of each row's model, keyed by row id. */
  rowFields: Record<string, RegistryField[]>
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The values to write, keyed by row id, then by field; an empty value clears the field. */
  writes: DocumentTranslations
  /** The language, as Medusa spells it. */
  locale: string
}

export type TranslationWrites = {
  create: CreateTranslationDTO[]
  update: UpdateTranslationDTO[]
  delete: string[]
}

/**
 * Builds the writes of `batchTranslationsWorkflow` that put values into a language's live translations,
 * by field. A field the writes leave out keeps its live value, an edit made in Medusa's screen included.
 * A `richtext` value is stored as its document's JSON, as Medusa stores a translation as text. A row that
 * is not the document's is dropped, a translation left with no field is deleted, and one that would not
 * change is not written.
 *
 * @param input - The rows, their fields, the live translations, the values and the language.
 * @returns The creates, the updates by id and the ids to delete.
 */
export const buildTranslationWrites = ({
  rows,
  rowFields,
  live,
  writes,
  locale,
}: TranslationWritesInput): TranslationWrites => {
  const result: TranslationWrites = { create: [], update: [], delete: [] }

  for (const row of rows) {
    if (!writes[row.id] || !rowFields[row.id]) {
      continue
    }

    const current = live[row.id]
    const values = formatStoredValues(writes[row.id], rowFields[row.id])
    const translations = dropEmptyValues({
      ...current?.translations,
      ...values,
    })
    const filled = Object.keys(translations).length > 0

    if (!current) {
      if (filled) {
        result.create.push({
          reference_id: row.id,
          reference: row.reference,
          locale_code: locale,
          translations,
        })
      }
      continue
    }

    if (!filled) {
      result.delete.push(current.id)
    } else if (!deepEqualObj(translations, current.translations)) {
      result.update.push({ id: current.id, translations })
    }
  }

  return result
}

/**
 * Turns a row's values into what the Translation module stores. A field its model does not have is left
 * out.
 *
 * @param values - The row's values.
 * @param fields - The fields of its model.
 * @returns The values, a `richtext` one as its document's JSON.
 */
const formatStoredValues = (
  values: Record<string, unknown>,
  fields: RegistryField[]
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in values)
      .map((field) => [
        field.name,
        formatStoredValue(field, values[field.name]),
      ])
  )

/**
 * Turns one value into what the Translation module stores.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns A `richtext` value as its document's JSON, or `null` without text; any other value as it was.
 */
const formatStoredValue = (field: RegistryField, value: unknown): unknown =>
  isRichTextField(field) ? formatStoredRichText(value) : value

/**
 * Leaves out the empty values of a translation, as the store answers the base value for them.
 *
 * @param translations - The translation's values.
 * @returns The values that are not empty.
 */
const dropEmptyValues = (
  translations: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(translations).filter(
      ([, value]) => !isEmptyTranslation(value)
    )
  )
