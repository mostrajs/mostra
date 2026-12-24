import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  type DocumentSchemaMode,
  type DocumentTranslations,
  findTranslationErrors,
  formatDocumentErrors,
  type RowReference,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsLocalization } from "../types/localization"
import { listTranslatableFields } from "../utils/list-translatable-fields"

export type ValidateCmsTranslationsInput = {
  /** The collection's slug. */
  collection: string
  /** The stored document with its blocks, whose live values are the originals. */
  document: Record<string, unknown>
  /** The document's rows. */
  rows: RowReference[]
  /** The translations a save sends, keyed by row id, then by field. */
  translations: DocumentTranslations
  /** Medusa's translation settings, which name the translatable fields. */
  localization: CmsLocalization
  /** `shape` at a save runs the host's rules of every save, and `publish` those of a publish after them. */
  mode: DocumentSchemaMode
}

/**
 * Refuses a save or a publish of a language whose translations do not fit the document: a row that is not
 * the document's, a field the projection does not mark translatable, a value its field's schema or the
 * host's rules refuse, and a translation of a field whose live original is empty, which Medusa would
 * ignore. The host's rules are the field's and the model's `serverValidation`, and at a publish their
 * `serverPublishValidation` after them.
 *
 * @throws `INVALID_DATA` with one `<path>: <message>` line per field.
 */
export const validateCmsTranslationsStep = createStep(
  "validate-cms-translations",
  async (input: ValidateCmsTranslationsInput, { container }) => {
    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const translatableFields = listTranslatableFields(
      registry,
      collection,
      input.localization.translatable_fields
    )
    const errors = findTranslationErrors({
      registry,
      collection,
      document: input.document,
      rows: input.rows,
      translatable: translatableFields,
      translations: input.translations,
      mode: input.mode,
    })

    if (errors.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        formatDocumentErrors(errors)
      )
    }

    return new StepResponse<void>(undefined)
  }
)
