import { z } from "@medusajs/framework/zod"
import {
  buildValueSchema,
  isRichTextField,
  type RegistryField,
} from "../../field"
import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import { listDocumentBlocks } from "../admin-shared/blocks/list-document-blocks"
import type { DocumentError } from "../admin-shared/types/document-errors"
import { buildDocumentShape } from "../blocks/build-document-shape"
import { normalizeRichText } from "../rich-text/normalize-rich-text"
import type { DocumentTranslations } from "../types/document-translations"
import type { RowReference } from "../types/row-reference"
import { mapRowFields } from "./map-row-fields"
import { isEmptyTranslation } from "./utils/is-empty-translation"

export type TranslationErrorsInput = {
  /** The resolved registry. */
  registry: Registry
  /** The document's collection. */
  collection: RegistryCollection
  /** The stored document with its blocks, whose live values are the originals. */
  document: Record<string, unknown>
  /** The document's rows. */
  rows: RowReference[]
  /** The names of the translatable fields per model reference. */
  translatable: Record<string, string[]>
  /** The translations a save sends, keyed by row id, then by field. */
  translations: DocumentTranslations
}

/**
 * Finds what a save's translations break: a row that is not the document's, a field that cannot be
 * translated, a value its field's schema refuses, and a translation of a field whose live original is
 * empty, which Medusa would ignore. An empty value clears a translation, so it is never refused but for
 * its row or its field.
 *
 * @param input - The registry, the collection, the stored document, its rows, the translatable fields and
 * the translations.
 * @returns One error per field, at `mostra_translations.<row id>.<field>`, empty when the save fits.
 */
export const findTranslationErrors = ({
  registry,
  collection,
  document,
  rows,
  translatable,
  translations,
}: TranslationErrorsInput): DocumentError[] => {
  const references = new Map(rows.map(({ id, reference }) => [id, reference]))
  const rowFields = mapRowFields(registry, collection, rows)
  const originals = mapRowOriginals(registry, collection, document)
  const errors: DocumentError[] = []

  for (const [rowId, values] of Object.entries(translations)) {
    const reference = references.get(rowId)

    if (!reference) {
      errors.push({
        path: `mostra_translations.${rowId}`,
        message: "This is not a row of this document.",
      })
      continue
    }

    for (const [name, value] of Object.entries(values)) {
      const field = findTranslatableField(
        rowFields[rowId] ?? [],
        translatable[reference] ?? [],
        name
      )
      const message = field
        ? findValueError(field, value, originals[rowId]?.[name])
        : "This field cannot be translated."

      if (message) {
        errors.push({ path: `mostra_translations.${rowId}.${name}`, message })
      }
    }
  }

  return errors
}

/**
 * Finds a field an editor may translate in a row.
 *
 * @param fields - The fields of the row's model.
 * @param names - The names of its model's translatable fields.
 * @param name - The field's name.
 * @returns The field, or `undefined` when it cannot be translated.
 */
const findTranslatableField = (
  fields: RegistryField[],
  names: string[],
  name: string
): RegistryField | undefined =>
  names.includes(name) ? fields.find((field) => field.name === name) : undefined

/**
 * Checks one translated value against its field's schema and its original.
 *
 * @param field - The field.
 * @param value - The translated value.
 * @param original - The field's live value in the base language.
 * @returns The message of the first problem, or `undefined` when the value fits.
 */
const findValueError = (
  field: RegistryField,
  value: unknown,
  original: unknown
): string | undefined => {
  if (isEmptyValue(field, value)) {
    return undefined
  }

  const result = buildValueSchema(z, field).safeParse(value)

  if (!result.success) {
    return result.error.issues[0]?.message
  }

  if (isEmptyValue(field, original)) {
    return "Fill it in the base language first."
  }

  return undefined
}

/**
 * Tells whether a value holds nothing: a `richtext` one without text, or any other one empty.
 *
 * @param field - The field.
 * @param value - The value.
 * @returns Whether it is empty.
 */
const isEmptyValue = (field: RegistryField, value: unknown): boolean =>
  isRichTextField(field)
    ? normalizeRichText(value) === null
    : isEmptyTranslation(value)

/**
 * Keys the stored document and each of its blocks at any depth by row id.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The stored document with its blocks.
 * @returns The live values of each row.
 */
const mapRowOriginals = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): Record<string, Record<string, unknown>> => {
  const shape = buildDocumentShape(registry, collection)
  const blocks = listDocumentBlocks(shape, document).map(({ block }) => [
    block.id as string,
    block,
  ])

  return Object.fromEntries([[document.id as string, document], ...blocks])
}
