import { z } from "@medusajs/framework/zod"
import {
  buildValueSchema,
  isRichTextField,
  type RegistryField,
} from "../../field"
import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import { isDocument } from "../../../shared/rich-text/utils/is-document"
import { isDocumentEmpty } from "../../../shared/rich-text/utils/is-document-empty"
import { findRuleIssues } from "../admin-shared/schema/find-rule-issues"
import { findSchemaMessage } from "../admin-shared/schema/utils/find-schema-message"
import { listModeSchemas } from "../admin-shared/schema/utils/list-mode-schemas"
import { normalizeRuleValue } from "../admin-shared/schema/utils/normalize-rule-value"
import type { DocumentError } from "../admin-shared/types/document-errors"
import type { DocumentSchemaMode } from "../admin-shared/constants/document-schema-mode"
import { listStoredBlocks } from "../blocks/list-stored-blocks"
import {
  EMPTY_ORIGINAL_MESSAGE,
  FOREIGN_ROW_MESSAGE,
  UNTRANSLATABLE_FIELD_MESSAGE,
} from "../constants/translation-messages"
import { normalizeRichText } from "../rich-text/normalize-rich-text"
import type { DocumentTranslations } from "../admin-shared/types/document-translations"
import type { RowModel } from "../types/row-model"
import type { ReferenceFields } from "../types/reference-fields"
import type { RowReference } from "../types/row-reference"
import { buildRowModels } from "./build-row-models"
import { buildRowTranslatableFields } from "./build-row-translatable-fields"
import { isEmptyTranslation } from "./utils/is-empty-translation"

export type TranslationErrorsInput = {
  /** The resolved registry. */
  registry: Registry
  /** The document's collection. */
  collection: RegistryCollection
  /** The stored document with its blocks, whose live values are the originals. */
  document: Record<string, unknown>
  /** The document's rows. */
  rowReferences: RowReference[]
  /** The names of the translatable fields per model reference. */
  translatableFields: ReferenceFields
  /** The translations a save sends, keyed by row id, then by field. */
  translations: DocumentTranslations
  /** `shape` runs the host's rules of every save, and `publish` those of a publish after them. */
  mode: DocumentSchemaMode
}

/** What the check of one row reads. */
type RowCheck = {
  rowId: string
  /** The row's model, or `undefined` for a row that is not the document's. */
  model: RowModel | undefined
  /** The names of the model's translatable fields. */
  translatableFields: string[]
  /** The row's translated values, by field. */
  translatedValues: Record<string, unknown>
  /** The row's live values in the base language. */
  original: Record<string, unknown>
  mode: DocumentSchemaMode
}

/**
 * Finds what a save's translations break: a row that is not the document's, a field that cannot be
 * translated, a value its field's schema or the host's rules refuse, and a translation of a field whose
 * live original is empty, which Medusa would ignore. An empty value clears a translation, so it is never
 * refused but for its row or its field.
 *
 * The host's rules of a field, its `serverValidation` and at a publish its `serverPublishValidation`, get
 * each filled value. The model's rules run once the row's fields pass, over the row's base values with
 * the filled translated values in their place. An issue at a field the save does not translate is the
 * base values' own, so it is left out.
 *
 * @param input - The registry, the collection, the stored document, its rows, the translatable fields, the
 * translations and the mode.
 * @returns One error per field, at `mostra_translations.<row id>.<field>`, empty when the save fits.
 */
export const findTranslationErrors = ({
  registry,
  collection,
  document,
  rowReferences,
  translatableFields,
  translations,
  mode,
}: TranslationErrorsInput): DocumentError[] => {
  const models = buildRowModels(registry, collection, rowReferences)
  const rowTranslatableFields = buildRowTranslatableFields(
    rowReferences,
    translatableFields
  )
  const originals = buildRowOriginals(registry, collection, document)

  return Object.entries(translations).flatMap(([rowId, translatedValues]) =>
    findRowErrors({
      rowId,
      model: models[rowId],
      translatableFields: rowTranslatableFields[rowId] ?? [],
      translatedValues,
      original: originals[rowId] ?? {},
      mode,
    })
  )
}

/**
 * Finds what one row's translations break: the row itself, then each field, then the model's rules.
 *
 * @param check - The row, its model, its translatable fields, its values, its original and the mode.
 * @returns The row's errors.
 */
const findRowErrors = (check: RowCheck): DocumentError[] => {
  const { rowId, model } = check

  if (!model) {
    return [
      {
        path: `mostra_translations.${rowId}`,
        message: FOREIGN_ROW_MESSAGE,
      },
    ]
  }

  const fieldErrors = findFieldErrors(check, model)

  return fieldErrors.length ? fieldErrors : findModelErrors(check, model)
}

/**
 * Finds the errors of each translated field of a row.
 *
 * @param check - The row, its translatable fields, its values, its original and the mode.
 * @param model - The row's model.
 * @returns One error per field that breaks a rule.
 */
const findFieldErrors = (check: RowCheck, model: RowModel): DocumentError[] => {
  const errors: DocumentError[] = []

  for (const [name, value] of Object.entries(check.translatedValues)) {
    const message = findFieldError(check, model, name, value)

    if (message) {
      errors.push({
        path: `mostra_translations.${check.rowId}.${name}`,
        message,
      })
    }
  }

  return errors
}

/**
 * Checks one translated field of a row: whether an editor may translate it, then its value.
 *
 * @param check - The row's translatable fields, its original and the mode.
 * @param model - The row's model.
 * @param name - The field's name.
 * @param value - The translated value.
 * @returns The message of the first problem, or `undefined` when the field fits.
 */
const findFieldError = (
  { translatableFields, original, mode }: RowCheck,
  model: RowModel,
  name: string,
  value: unknown
): string | undefined => {
  const field = model.fields.find((candidate) => candidate.name === name)

  if (!field || !translatableFields.includes(name)) {
    return UNTRANSLATABLE_FIELD_MESSAGE
  }

  return findValueError(field, value, original[name], model, mode)
}

/**
 * Checks one translated value against its field's schema, its original and the host's rules of the field.
 *
 * @param field - The field.
 * @param value - The translated value.
 * @param original - The field's live value in the base language.
 * @param model - The field's model, with the host's rules.
 * @param mode - Which of the host's rules run.
 * @returns The message of the first problem, or `undefined` when the value fits.
 */
const findValueError = (
  field: RegistryField,
  value: unknown,
  original: unknown,
  model: RowModel,
  mode: DocumentSchemaMode
): string | undefined => {
  if (isEmptySentValue(field, value)) {
    return undefined
  }

  const parsed = buildValueSchema(z, field).safeParse(value)

  if (!parsed.success) {
    return parsed.error.issues[0]?.message
  }

  if (isEmptyStoredValue(field, original)) {
    return EMPTY_ORIGINAL_MESSAGE
  }

  const fieldRules = listModeSchemas(mode, model.schemas.fields[field.name])

  return findSchemaMessage(fieldRules, normalizeRuleValue(value))
}

/**
 * Runs the model's rules over a row's base values with its filled translated values in their place. An
 * issue at a translated field is reported there, one at the row is reported at the row, and one at
 * another field is the base values' own and left out.
 *
 * @param check - The row, its values, its original and the mode.
 * @param model - The row's model, with the host's rules.
 * @returns The errors of the first rule that fails, empty when they all pass.
 */
const findModelErrors = (
  { rowId, translatedValues, original, mode }: RowCheck,
  model: RowModel
): DocumentError[] => {
  const rules = listModeSchemas(mode, model.schemas.model)
  const filledValues = pickFilledSentValues(model.fields, translatedValues)
  const rowValues = { ...original, ...filledValues }

  for (const rule of rules) {
    const issues = findRuleIssues(z, rule, model.fields, rowValues, (key) =>
      isUntranslatedField(model.fields, translatedValues, key)
    )

    if (issues.length) {
      return issues.map(({ path: [key], message }) => ({
        path: formatIssuePath(rowId, model.fields, key),
        message,
      }))
    }
  }

  return []
}

/**
 * Tells whether an issue of the model's rules is at a field the save does not translate, so it is the base
 * values' own and left out.
 *
 * @param fields - The fields of the row's model.
 * @param translatedValues - The row's translated values.
 * @param key - The issue's first path key.
 * @returns Whether the key names a field the values leave out.
 */
const isUntranslatedField = (
  fields: RegistryField[],
  translatedValues: Record<string, unknown>,
  key: PropertyKey | undefined
): boolean => isFieldName(fields, key) && !(String(key) in translatedValues)

/**
 * Formats where an issue of the model's rules is reported: at the translated field it names, or at the row.
 *
 * @param rowId - The row's id.
 * @param fields - The fields of the row's model.
 * @param key - The issue's first path key.
 * @returns The error's path.
 */
const formatIssuePath = (
  rowId: string,
  fields: RegistryField[],
  key: PropertyKey | undefined
): string =>
  isFieldName(fields, key)
    ? `mostra_translations.${rowId}.${String(key)}`
    : `mostra_translations.${rowId}`

/**
 * Keeps the translated values a save sends that are filled, as the store answers the base value for an
 * empty one. A `richtext` document without text counts as empty, as `isEmptySentValue` says.
 *
 * @param fields - The fields of the row's model.
 * @param translatedValues - The row's translated values, as the save sends them.
 * @returns The filled values, by field.
 */
const pickFilledSentValues = (
  fields: RegistryField[],
  translatedValues: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in translatedValues)
      .filter((field) => !isEmptySentValue(field, translatedValues[field.name]))
      .map(({ name }) => [name, translatedValues[name]])
  )

/**
 * Tells whether a path key names a field of the model.
 *
 * @param fields - The fields of the model.
 * @param key - The key.
 * @returns Whether it is a field's name.
 */
const isFieldName = (
  fields: RegistryField[],
  key: PropertyKey | undefined
): boolean => fields.some(({ name }) => name === key)

/**
 * Tells whether a translated value a save sends clears its field: `null`, left out, an empty text, or for
 * a `richtext` field a document without text. Any other value goes to the field's schema, which refuses what is not a
 * value of the field.
 *
 * @param field - The field.
 * @param value - The translated value.
 * @returns Whether it is empty.
 */
const isEmptySentValue = (field: RegistryField, value: unknown): boolean =>
  isEmptyTranslation(value) ||
  (isRichTextField(field) && isDocument(value) && isDocumentEmpty(value))

/**
 * Tells whether a stored value holds nothing, such as a live original: a `richtext` one without text,
 * stored as a document, as its JSON or as text, or any other one empty.
 *
 * @param field - The field.
 * @param value - The live value.
 * @returns Whether it is empty.
 */
const isEmptyStoredValue = (field: RegistryField, value: unknown): boolean =>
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
const buildRowOriginals = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown>
): Record<string, Record<string, unknown>> => {
  const blocks = listStoredBlocks(registry, collection, document).map(
    ({ block }) => [block.id as string, block]
  )

  return Object.fromEntries([[document.id as string, document], ...blocks])
}
