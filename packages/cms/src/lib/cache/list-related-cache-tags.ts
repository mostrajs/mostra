import type { RegistryCollection } from "../collection/types/collection"
import type { Registry } from "../registry/types/registry"
import { buildCollectionCacheTag } from "./build-collection-cache-tag"

/**
 * Checks whether a collection has a relation to a collection.
 *
 * @param collection - The collection whose relations are checked.
 * @param slug - The slug of the collection a relation may point at.
 * @returns Whether one of its relations points at that collection.
 */
const hasRelationTo = (
  collection: Pick<RegistryCollection, "relations">,
  slug: string
): boolean =>
  Object.values(collection.relations).some(({ target }) => target === slug)

/**
 * Lists the cache tag of each collection with a relation to a collection, from the collections' relation
 * maps. A cached read of such a collection may hold a document of that collection, or may have found
 * none because each one was a draft, so a write of that collection clears these tags too.
 *
 * @param collections - Every registered collection.
 * @param slug - The slug of the collection written.
 * @returns The tags, a collection with a relation to itself included.
 */
export const listRelatedCacheTags = (
  collections: Registry["collections"],
  slug: string
): string[] =>
  Object.values(collections)
    .filter((collection) => hasRelationTo(collection, slug))
    .map((collection) => buildCollectionCacheTag(collection))
