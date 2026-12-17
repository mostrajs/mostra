import { buildCollectionCacheTag } from "../../../lib/cache/build-collection-cache-tag"
import type { RegistryCollection } from "../../../lib/collection/types/collection"

type CacheOptions = {
  cache?: { enable: true; tags: string[]; computeAutomaticTags: true }
}

/**
 * Builds the options of a `query.graph` read of a collection's documents. A cached read is tagged with the
 * collection's list tag beside the tags of what it found, as an empty result gets no tag of its own.
 *
 * @param collection - The collection read.
 * @param cached - Whether to read through the Caching Module.
 * @returns The options, empty for a read of the database.
 */
export const buildCacheOptions = (
  collection: Pick<RegistryCollection, "key">,
  cached: boolean | undefined
): CacheOptions => {
  if (!cached) {
    return {}
  }

  return {
    cache: {
      enable: true,
      tags: [buildCollectionCacheTag(collection)],
      computeAutomaticTags: true,
    },
  }
}
