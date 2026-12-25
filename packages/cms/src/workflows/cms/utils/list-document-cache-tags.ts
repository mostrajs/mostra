import { TRANSLATION_LIST_CACHE_TAG } from "@medusajs/framework/utils"
import { formatCollectionCacheTag } from "../../../lib/cache"
import type { RegistryCollection } from "../../../lib/collection"

/**
 * Lists the tags a cached read of a collection's documents carries besides the tags of what it found. The
 * collection's list tag clears an empty result too, which gets no tag of its own. Medusa's translation list
 * tag, which every write of a translation clears, is added for a read in a language.
 *
 * @param collection - The collection read.
 * @param locale - The language of the read, if any.
 * @returns The collection's list tag, and Medusa's translation list tag for a read in a language.
 */
export const listDocumentCacheTags = (
  collection: Pick<RegistryCollection, "key">,
  locale: string | undefined
): string[] => {
  const collectionTag = formatCollectionCacheTag(collection)

  return locale ? [collectionTag, TRANSLATION_LIST_CACHE_TAG] : [collectionTag]
}
