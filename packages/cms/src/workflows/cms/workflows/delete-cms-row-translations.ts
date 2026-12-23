import { batchTranslationsWorkflow } from "@medusajs/medusa/core-flows"
import { TRANSLATION_LIST_CACHE_TAG } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearCmsCacheStep } from "../steps/clear-cms-cache"
import { listCmsRowTranslationsStep } from "../steps/list-cms-row-translations"
import { prepareCmsRemovedRowsStep } from "../steps/prepare-cms-removed-rows"

export type DeleteCmsRowTranslationsInput = {
  /** The collection's slug. */
  collection: string
  /** The stored document with its blocks, before the write. */
  before: Record<string, unknown>
  /** The document as read after the write, or `null` when the write deleted it. */
  after: Record<string, unknown> | null
}

/**
 * Deletes the translations, in every language, of the rows a write of the base removed: a block a save or
 * a publish dropped, the blocks under it, or every row of a deleted document. Other workflows run it as a
 * step after their writes, so no translation outlives its row.
 *
 * Step order:
 *   1. prepareCmsRemovedRowsStep - lists the rows the write removed
 *   2. listCmsRowTranslationsStep - reads the ids of their translations in every language
 *   3. when("delete-cms-removed-translations"), with translations: batchTranslationsWorkflow, which
 *      deletes them (T10) -> clearCmsCacheStep, which clears the cached reads in every language
 *
 * During compensation `batchTranslationsWorkflow` restores what it deleted.
 */
export const deleteCmsRowTranslationsWorkflow = createWorkflow(
  "delete-cms-row-translations",
  (input: DeleteCmsRowTranslationsInput) => {
    const removed = prepareCmsRemovedRowsStep(input)
    const ids = listCmsRowTranslationsStep({ reference_ids: removed })

    when(
      "delete-cms-removed-translations",
      { ids },
      ({ ids }) => ids.length > 0
    ).then(() => {
      batchTranslationsWorkflow.runAsStep({
        input: transform({ ids }, ({ ids }) => ({
          create: [],
          update: [],
          delete: ids,
        })),
      })
      clearCmsCacheStep({ tags: [TRANSLATION_LIST_CACHE_TAG] })
    })

    return new WorkflowResponse(ids)
  }
)
