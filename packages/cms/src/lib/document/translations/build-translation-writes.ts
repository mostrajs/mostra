import type {
  CreateTranslationDTO,
  UpdateTranslationDTO,
} from "@medusajs/framework/types"
import { deepEqualObj } from "@medusajs/framework/utils"
import { isRichTextField, type RegistryField } from "../../field"
import { parseRichTextFields } from "../rich-text/parse-rich-text-fields"
import { formatStoredRichText } from "../rows/utils/format-stored-rich-text"
import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import type {
  LiveTranslation,
  LiveTranslations,
} from "../types/live-translation"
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
export const buildTranslationWrites = (
  input: TranslationWritesInput
): TranslationWrites => {
  const result: TranslationWrites = { create: [], update: [], delete: [] }

  for (const row of input.rows) {
    pushRowWrite(result, row, input)
  }

  return result
}

/**
 * Pushes the write of one row: a create for a row with no live translation, a delete for one left with no
 * field, an update for one whose values change, and nothing otherwise.
 *
 * @param result - The writes being built.
 * @param row - The row.
 * @param input - The rows' fields, the live translations, the values and the language.
 */
const pushRowWrite = (
  result: TranslationWrites,
  row: RowReference,
  { rowFields, live, writes, locale }: TranslationWritesInput
): void => {
  const fields = rowFields[row.id]
  const values = writes[row.id]

  if (!values || !fields) {
    return
  }

  const current: LiveTranslation | undefined = live[row.id]
  const stored = formatStoredValues(values, fields)
  const translations = pickFilledValues({ ...current?.translations, ...stored })
  const filled = Object.keys(translations).length > 0

  if (!current && filled) {
    result.create.push({
      reference_id: row.id,
      reference: row.reference,
      locale_code: locale,
      translations,
    })
  } else if (current && !filled) {
    result.delete.push(current.id)
  } else if (current && !isSameTranslation(translations, current, fields)) {
    result.update.push({ id: current.id, translations })
  }
}

/**
 * Tells whether a row's new values equal its live translation. A `richtext` value is compared as its
 * document, as a draft read back from `jsonb` holds its keys in another order than the text Medusa stores.
 *
 * @param translations - The row's new values, as the Translation module stores them.
 * @param current - The row's live translation.
 * @param fields - The fields of the row's model.
 * @returns Whether nothing would change.
 */
const isSameTranslation = (
  translations: Record<string, unknown>,
  current: LiveTranslation,
  fields: RegistryField[]
): boolean => {
  const richTextFields = fields.filter(isRichTextField)
  const next = parseRichTextFields(translations, richTextFields)
  const previous = parseRichTextFields(current.translations, richTextFields)

  return deepEqualObj(next, previous)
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
 * Keeps the values of a translation that are not empty, as the store answers the base value for an empty
 * one.
 *
 * @param translations - The translation's values.
 * @returns The values that are not empty.
 */
const pickFilledValues = (
  translations: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(translations).filter(
      ([, value]) => !isEmptyTranslation(value)
    )
  )
