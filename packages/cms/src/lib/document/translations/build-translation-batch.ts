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
import type { RowModel } from "../types/row-model"
import type { RowReference } from "../types/row-reference"
import { isEmptyTranslation } from "./utils/is-empty-translation"

export type TranslationBatchInput = {
  /** The document's rows. */
  rowReferences: RowReference[]
  /** The model of each row, keyed by row id. */
  rowModels: Record<string, RowModel>
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The translations to put live, keyed by row id, then by field; an empty value clears the field. */
  translations: DocumentTranslations
  /** The language, as Medusa spells it. */
  locale: string
}

/** The input of `batchTranslationsWorkflow`: the translations to create, to update by id and to delete. */
export type TranslationBatch = {
  create: CreateTranslationDTO[]
  update: UpdateTranslationDTO[]
  delete: string[]
}

/**
 * Builds the translationBatch of `batchTranslationsWorkflow` that puts translations into a language's live ones, by
 * field. A field the translations leave out keeps its live value, an edit made in Medusa's screen included.
 * A `richtext` value is stored as its document's JSON, as Medusa stores a translation as text. A row that
 * is not the document's is dropped, a translation left with no field is deleted, and one that would not
 * change is not written.
 *
 * @param input - The rows, their models, the live translations, the translations to put live and the
 * language.
 * @returns The creates, the updates by id and the ids to delete.
 */
export const buildTranslationBatch = (
  input: TranslationBatchInput
): TranslationBatch => {
  const translationBatch: TranslationBatch = {
    create: [],
    update: [],
    delete: [],
  }

  for (const row of input.rowReferences) {
    pushRowWrite(translationBatch, row, input)
  }

  return translationBatch
}

/**
 * Pushes the write of one row: a create for a row with no live translation, a delete for one left with no
 * field, an update for one whose values change, and nothing otherwise.
 *
 * @param translationBatch - The batch being built.
 * @param row - The row.
 * @param input - The rows' models, the live translations, the translations to put live and the language.
 */
const pushRowWrite = (
  translationBatch: TranslationBatch,
  row: RowReference,
  { rowModels, live, translations, locale }: TranslationBatchInput
): void => {
  const model = rowModels[row.id]
  const rowTranslations = translations[row.id]

  if (!rowTranslations || !model) {
    return
  }

  const { fields } = model
  const liveTranslation: LiveTranslation | undefined = live[row.id]
  const storedTranslations = prepareStoredTranslationValues(
    rowTranslations,
    fields
  )
  const nextTranslations = pickFilledTranslations({
    ...liveTranslation?.translations,
    ...storedTranslations,
  })
  const hasFilledFields = Object.keys(nextTranslations).length > 0

  if (!liveTranslation && hasFilledFields) {
    translationBatch.create.push({
      reference_id: row.id,
      reference: row.reference,
      locale_code: locale,
      translations: nextTranslations,
    })
    return
  }

  if (liveTranslation && !hasFilledFields) {
    translationBatch.delete.push(liveTranslation.id)
    return
  }

  if (
    liveTranslation &&
    !isSameTranslation(nextTranslations, liveTranslation, fields)
  ) {
    translationBatch.update.push({
      id: liveTranslation.id,
      translations: nextTranslations,
    })
  }
}

/**
 * Tells whether a row's new values equal its live translation. A `richtext` value is compared as its
 * document, as a draft read back from `jsonb` holds its keys in another order than the text Medusa stores.
 *
 * @param translations - The row's new values, as the Translation module stores them.
 * @param liveTranslation - The row's live translation.
 * @param fields - The fields of the row's model.
 * @returns Whether nothing would change.
 */
const isSameTranslation = (
  translations: Record<string, unknown>,
  liveTranslation: LiveTranslation,
  fields: RegistryField[]
): boolean => {
  const richTextFields = fields.filter(isRichTextField)
  const parsedNext = parseRichTextFields(translations, richTextFields)
  const parsedLive = parseRichTextFields(
    liveTranslation.translations,
    richTextFields
  )

  return deepEqualObj(parsedNext, parsedLive)
}

/**
 * Turns a row's values into what the Translation module stores. A field its model does not have is left
 * out.
 *
 * @param rowTranslations - The row's values.
 * @param fields - The fields of its model.
 * @returns The values, a `richtext` one as its document's JSON.
 */
const prepareStoredTranslationValues = (
  rowTranslations: Record<string, unknown>,
  fields: RegistryField[]
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in rowTranslations)
      .map((field) => [
        field.name,
        formatStoredValue(field, rowTranslations[field.name]),
      ])
  )

/**
 * Turns one value into what the Translation module stores.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns A `richtext` value as its document's JSON, or `null` for an empty one; any other value as it was.
 */
const formatStoredValue = (field: RegistryField, value: unknown): unknown =>
  isRichTextField(field) ? formatStoredRichText(field, value) : value

/**
 * Keeps the values of a translation that are not empty, as the store answers the base value for an empty
 * one. A `richtext` value is already its document's JSON, or `null` for an empty one.
 *
 * @param translations - The translation's values.
 * @returns The values that are not empty.
 */
const pickFilledTranslations = (
  translations: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(translations).filter(
      ([, value]) => !isEmptyTranslation(value)
    )
  )
