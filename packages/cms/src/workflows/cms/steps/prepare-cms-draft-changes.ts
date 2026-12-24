import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildRowTranslatableFields,
  type DocumentTranslations,
  pickDraftChanges,
  type RowReference,
} from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CmsLocalization } from "../types/localization"
import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "../utils/is-draft-version"
import { listTranslatableFields } from "../utils/list-translatable-fields"

export type PrepareCmsDraftChangesInput = {
  /** The collection's slug. */
  collection: string
  /** The document's rows. */
  rows: RowReference[]
  /** The language's latest version with its snapshot; none, or one that is not a draft, changes nothing. */
  latest_version: CmsVersionRecord | undefined
  /** Medusa's translation settings, which name the translatable fields. */
  localization: CmsLocalization
}

/**
 * Picks a language's draft changes, the values the draft puts over its live translations: the fields its
 * `draft_fields` name, for the rows of the document and the fields that can still be translated, as
 * `pickDraftChanges` describes. A language with no draft changes nothing.
 */
export const prepareCmsDraftChangesStep = createStep(
  "prepare-cms-draft-changes",
  async (input: PrepareCmsDraftChangesInput, { container }) => {
    if (!isDraftVersion(input.latest_version)) {
      return new StepResponse<DocumentTranslations>({})
    }

    const { registry, collection } = await container
      .resolve<CmsModuleService>(CMS_MODULE)
      .getCollection(input.collection)
    const translatableFields = listTranslatableFields(
      registry,
      collection,
      input.localization.translatable_fields
    )
    const allowedFields = buildRowTranslatableFields(
      input.rows,
      translatableFields
    )
    const draftChanges = pickDraftChanges(
      (input.latest_version.snapshot ?? {}) as DocumentTranslations,
      input.latest_version.draft_fields,
      allowedFields
    )

    return new StepResponse<DocumentTranslations>(draftChanges)
  }
)
