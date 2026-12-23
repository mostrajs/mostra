import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  type DocumentTranslations,
  pickDraftWrites,
  type RowReference,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsLocalization } from "../types/localization"
import type { CmsVersionRecord } from "../types/version-record"
import { listTranslatableFields } from "../utils/list-translatable-fields"

export type PrepareCmsDraftWritesInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The language's latest version with its snapshot; none, or one that is not a draft, writes nothing. */
  latest: CmsVersionRecord | undefined
  /** Medusa's translation settings, which name the translatable fields. */
  localization: CmsLocalization
}

/**
 * Picks the values a language's draft writes over its live translations: the fields its `draft_fields`
 * name, for the rows of the document and the fields that can still be translated, as `pickDraftWrites`
 * describes. A language with no draft writes nothing.
 */
export const prepareCmsDraftWritesStep = createStep(
  "prepare-cms-draft-writes",
  async (input: PrepareCmsDraftWritesInput, { container }) => {
    if (input.latest?.status !== "draft") {
      return new StepResponse<DocumentTranslations>({})
    }

    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const translatable = listTranslatableFields(
      registry,
      collection,
      input.localization.translatable_fields
    )
    const allowed = Object.fromEntries(
      input.rows.map(({ id, reference }) => [id, translatable[reference] ?? []])
    )
    const writes = pickDraftWrites(
      (input.latest.snapshot ?? {}) as DocumentTranslations,
      input.latest.draft_fields,
      allowed
    )

    return new StepResponse<DocumentTranslations>(writes)
  }
)
