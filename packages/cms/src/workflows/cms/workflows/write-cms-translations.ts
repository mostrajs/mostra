import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import { TRANSLATION_LIST_CACHE_TAG } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type {
  LiveTranslations,
  ReferenceFields,
  RowReference,
  TranslationBatch,
} from "../../../lib/document"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { validateCmsHiddenTranslationsStep } from "../steps/validate-cms-hidden-translations"

export type WriteCmsTranslationsWorkflowInput = {
  /** The document's rows. */
  rows: RowReference[]
  /** The live translations of the rows in the language. */
  live: LiveTranslations
  /** The batch of `batchTranslationsWorkflow` to run over them. */
  translation_batch: TranslationBatch
  /** The `.translatable()` columns Medusa's translation settings leave out, per model reference. */
  hidden_fields: ReferenceFields
}

/**
 * Writes a batch over a language's live translations of a document, then clears the cached reads. Other
 * workflows run it as a step once they have decided the batch.
 *
 * Step order:
 *   1. validateCmsHiddenTranslationsStep - refuses a batch that would erase values Medusa's settings hide
 *   2. batchTranslationsWorkflow - writes the batch
 *   3. deleteCmsCacheStep - clears the cached reads in every language
 *
 * During compensation `batchTranslationsWorkflow` undoes its writes.
 */
export const writeCmsTranslationsWorkflow = createWorkflow(
  "write-cms-translations",
  (input: WriteCmsTranslationsWorkflowInput) => {
    validateCmsHiddenTranslationsStep(input)

    batchTranslationsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => input.translation_batch),
    })
    deleteCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })

    return new WorkflowResponse(undefined)
  }
)
