import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { buildCollectionCacheTag } from "../../../lib/cache/build-collection-cache-tag"
import { listRelatedCacheTags } from "../../../lib/cache/list-related-cache-tags"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type {
  DocumentWrite,
  RowCalls,
} from "../../../lib/document/types/document-write"

export type ClearCmsCacheInput = {
  /** The collection's slug. */
  collection: string
  /** The write the workflow made, the document's own row among its rows. */
  write: DocumentWrite
}

/**
 * Lists the ids of the rows the calls write.
 *
 * @param calls - The create or the update calls of a write.
 * @returns The ids.
 */
const listRowIds = (calls: RowCalls): unknown[] =>
  calls.flatMap(({ rows }) => rows.map(({ id }) => id))

/**
 * Clears what the Caching Module holds of the rows a write touched and of the collection's lists, so the
 * store's next read answers the write. Module events clear the same tags, but only after the workflow
 * ends, too late for a read that follows at once.
 *
 * The tags are the Caching Module's own, `computeTags` with the operation of each row: `created`,
 * `updated` or `deleted`. Every row has its id before the write, a new one included, and the
 * document's tag is among them, so a cached read of the document goes whatever block changed. The
 * collection's tag is added as it is, for a cached read that found nothing. So is the tag of each
 * collection with a relation to it, from `listRelatedCacheTags`: a cached read of a tag whose only recipe
 * was a draft holds no tag of the recipe, nor does a list filtered by a relation.
 *
 * Without the Caching Module it does nothing. It has no compensation: after a rollback the next read
 * fills the cache again from what is stored.
 */
export const clearCmsCacheStep = createStep(
  "clear-cms-cache",
  async (input: ClearCmsCacheInput, { container }) => {
    const caching = container.resolve<ICachingModuleService | undefined>(
      Modules.CACHING,
      { allowUnregistered: true }
    )

    if (!caching) {
      return new StepResponse(undefined)
    }

    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const createdIds = listRowIds(input.write.create)
    const updatedIds = listRowIds(input.write.update)
    const deletedIds = input.write.delete.flatMap(({ ids }) => ids)
    const changes = [
      { operation: "created", ids: createdIds },
      { operation: "updated", ids: updatedIds },
      { operation: "deleted", ids: deletedIds },
    ] as const
    const rowTags = await Promise.all(
      changes
        .filter(({ ids }) => ids.length)
        .map(({ operation, ids }) => {
          const rows = ids.map((id) => ({ id }))

          return caching.computeTags({ rows }, { operation })
        })
    )
    const collectionTag = buildCollectionCacheTag(collection)
    const relatedTags = listRelatedCacheTags(
      registry.collections,
      input.collection
    )
    const tags = new Set([...rowTags.flat(), collectionTag, ...relatedTags])

    await caching.clear({ tags: [...tags] })

    return new StepResponse(undefined)
  }
)
