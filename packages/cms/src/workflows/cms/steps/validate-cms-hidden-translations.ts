import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type {
  LiveTranslations,
  ReferenceFields,
  RowReference,
  TranslationBatch,
} from "../../../lib/document"

export type ValidateCmsHiddenTranslationsInput = {
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The batch of `batchTranslationsWorkflow` about to run. */
  translation_batch: TranslationBatch
  /** The `.translatable()` columns Medusa's translation settings leave out, per model reference. */
  hidden_fields: ReferenceFields
}

/**
 * Refuses a batch over a language's live translations that would erase values Medusa's translation
 * settings hide. Medusa drops a hidden field from every read, so an update writes a record back without
 * its value, and a delete removes it. A record the batch leaves alone and a row whose model hides nothing
 * pass. A create has nothing to erase.
 *
 * The message names each model by the reference Medusa's settings list it under, with its hidden fields.
 *
 * @throws `NOT_ALLOWED` when the batch updates or deletes the record of a row whose model hides a field.
 */
export const validateCmsHiddenTranslationsStep = createStep(
  "validate-cms-hidden-translations",
  async (input: ValidateCmsHiddenTranslationsInput) => {
    const written = listWrittenRecordIds(input.translation_batch)
    const references = new Set(
      input.rows
        .filter((row) => isErasingWrite(row, input, written))
        .map(({ reference }) => reference)
    )

    if (references.size) {
      const hiddenModelsText = [...references]
        .map((reference) => formatHiddenModel(reference, input.hidden_fields))
        .join(", ")

      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Settings > Translations hides fields this change would erase: ${hiddenModelsText}. Show them there first.`
      )
    }

    return new StepResponse<void>(undefined)
  }
)

/**
 * Lists the ids of the translation records the batch updates or deletes.
 *
 * @param translationBatch - The batch.
 * @returns The ids.
 */
const listWrittenRecordIds = (
  translationBatch: TranslationBatch
): Set<string> =>
  new Set([
    ...translationBatch.update.map(({ id }) => id),
    ...translationBatch.delete,
  ])

/**
 * Tells whether the batch updates or deletes a row's record while its model hides a field.
 *
 * @param row - The row.
 * @param input - The live translations and the hidden fields.
 * @param written - The ids of the records the batch updates or deletes.
 * @returns Whether the write would erase a hidden value.
 */
const isErasingWrite = (
  row: RowReference,
  { live, hidden_fields }: ValidateCmsHiddenTranslationsInput,
  written: Set<string>
): boolean => {
  const record = live[row.id]

  return Boolean(
    record && written.has(record.id) && hidden_fields[row.reference]?.length
  )
}

/**
 * Names a model and its hidden fields for the message.
 *
 * @param reference - The model's reference.
 * @param hiddenFields - The hidden fields per model reference.
 * @returns Such as `test_card (subtitle, body)`.
 */
const formatHiddenModel = (
  reference: string,
  hiddenFields: ReferenceFields
): string => `${reference} (${hiddenFields[reference].join(", ")})`
