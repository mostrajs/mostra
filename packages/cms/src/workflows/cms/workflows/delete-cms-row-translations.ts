import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import { TRANSLATION_LIST_CACHE_TAG } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { listCmsTranslationIdsStep } from "../steps/list-cms-translation-ids"

export type DeleteCmsRowTranslationsWorkflowInput = {
  /** The translationIds of the rows a write of the base removed. */
  reference_ids: string[]
}

/**
 * Deletes the translations, in every language, of the rows a write of the base removed: a block a save or
 * a publish dropped, the blocks under it, or every row of a deleted document. Other workflows run it as a
 * step after their writes, so no translation outlives its row. The caller names the rows:
 * `prepareCmsRemovedRowsStep` lists those of a save or a publish, and `deleteCmsDocumentContentStep` returns
 * those of a deleted document.
 *
 * Step order:
 *   1. listCmsTranslationIdsStep - reads the ids of the rows' translations in every language
 *   2. when("delete-cms-removed-translations"), with translations: batchTranslationsWorkflow, which
 *      deletes them -> deleteCmsCacheStep, which clears the cached reads in every language
 *
 * During compensation `batchTranslationsWorkflow` restores what it deleted.
 */
export const deleteCmsRowTranslationsWorkflow = createWorkflow(
  "delete-cms-row-translations",
  (input: DeleteCmsRowTranslationsWorkflowInput) => {
    const translationIds = listCmsTranslationIdsStep(input)

    when(
      "delete-cms-removed-translations",
      { translationIds },
      ({ translationIds }) => translationIds.length > 0
    ).then(() => {
      batchTranslationsWorkflow.runAsStep({
        input: transform({ translationIds }, ({ translationIds }) => ({
          create: [],
          update: [],
          delete: translationIds,
        })),
      })
      deleteCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })
    })

    return new WorkflowResponse(translationIds)
  }
)
