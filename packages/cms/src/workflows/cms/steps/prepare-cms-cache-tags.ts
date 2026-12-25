import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  formatCollectionCacheTag,
  listRelatedCacheTags,
} from "../../../lib/cache"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import {
  type DocumentWrite,
  listAllRowIds,
  type RowCalls,
} from "../../../lib/document"

export type PrepareCmsCacheTagsInput = {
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
const listCallRowIds = (calls: RowCalls): unknown[] =>
  calls.flatMap(({ rows }) => rows.map(({ id }) => id))

/**
 * Lists the Caching Module's tags of rows written by one kind of operation.
 *
 * @param caching - The Caching Module.
 * @param operation - What the write did to the rows.
 * @param ids - The rows' ids.
 * @returns The tags.
 */
const listOperationCacheTags = (
  caching: ICachingModuleService,
  operation: "created" | "updated" | "deleted",
  ids: unknown[]
): Promise<string[]> => {
  const rows = ids.map((id) => ({ id }))

  return caching.computeTags({ rows }, { operation })
}

/**
 * Lists the tags of every row a write created, updated or deleted.
 *
 * @param caching - The Caching Module.
 * @param write - The write.
 * @returns The tags, a kind of operation without rows adding none.
 */
const listRowCacheTags = async (
  caching: ICachingModuleService,
  write: DocumentWrite
): Promise<string[]> => {
  const changes = [
    { operation: "created", ids: listCallRowIds(write.create) },
    { operation: "updated", ids: listCallRowIds(write.update) },
    { operation: "deleted", ids: listAllRowIds(write.delete) },
  ] as const
  const tags = await Promise.all(
    changes
      .filter(({ ids }) => ids.length)
      .map(({ operation, ids }) =>
        listOperationCacheTags(caching, operation, ids)
      )
  )

  return tags.flat()
}

/**
 * Decides the tags of what the Caching Module holds of the rows a write touched and of the collection's
 * lists, which `delete-cms-cache` clears so the store's next read answers the write.
 *
 * The tags are the Caching Module's own, `computeTags` with the operation of each row: `created`,
 * `updated` or `deleted`. Every row has its id before the write, a new one included, and the
 * document's tag is among them, so a cached read of the document goes whatever block changed. The
 * collection's tag is added as it is, for a cached read that found nothing. So is the tag of each
 * collection with a relation to it, from `listRelatedCacheTags`: a cached read of a tag whose only post
 * was a draft holds no tag of the post, nor does a list filtered by a relation.
 *
 * Without the Caching Module it answers no tags.
 */
export const prepareCmsCacheTagsStep = createStep(
  "prepare-cms-cache-tags",
  async (input: PrepareCmsCacheTagsInput, { container }) => {
    const caching = container.resolve<ICachingModuleService | undefined>(
      Modules.CACHING,
      { allowUnregistered: true }
    )

    if (!caching) {
      return new StepResponse<string[]>([])
    }

    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const rowTags = await listRowCacheTags(caching, input.write)
    const collectionTag = formatCollectionCacheTag(collection)
    const relatedTags = listRelatedCacheTags(
      registry.collections,
      input.collection
    )

    const tags = new Set([...rowTags, collectionTag, ...relatedTags])

    return new StepResponse<string[]>([...tags])
  }
)
