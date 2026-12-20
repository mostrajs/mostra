import { formatContentTypePath } from "../../config/utils/format-content-type-path"
import type { CollectionConfig } from "../../config/types/collection"
import type { PreparedCollection } from "../types/collection"
import type { StoreQuery, StoreQueryInput } from "../types/store-query"
import { listRelationFilters } from "./list-relation-filters"
import { prepareStoreQuery } from "./prepare-store-query"

/** A collection as `prepareCollection` builds it, before its store routes' query. */
type DescribedCollection = Omit<PreparedCollection, "storeQuery">

/**
 * Builds a collection's store routes' query through `prepareStoreQuery`, with the filters of its
 * relations from `listRelationFilters`.
 *
 * @param collection - The collection.
 * @param config - The collection's config, which holds its `store` config.
 * @param collections - Every collection, by slug, which its relations point at.
 * @param reach - The registry's block types and how deep areas nest.
 * @returns The query.
 * @throws What `prepareStoreQuery` throws.
 */
const prepareCollectionStoreQuery = (
  collection: DescribedCollection,
  config: CollectionConfig,
  collections: Record<string, DescribedCollection>,
  reach: Pick<StoreQueryInput, "blocks" | "maxDepth">
): StoreQuery => {
  const relations = listRelationFilters(collection.relations, collections)
  const input: StoreQueryInput = {
    fields: collection.fields,
    columns: collection.storeColumns,
    areas: collection.areas,
    relations,
    ...reach,
  }

  return prepareStoreQuery(
    input,
    config.store || undefined,
    formatContentTypePath("collection", collection.slug)
  )
}

/**
 * Adds to each collection its store routes' query, once every collection is prepared, as a relation's
 * filter reads the fields of its target.
 *
 * @param collections - Every collection, by slug, as `prepareCollection` builds it.
 * @param configs - Every collection's config, in config order.
 * @param reach - The registry's block types and how deep areas nest, which the store's queries follow.
 * @returns The collections, by slug, each with its store routes' query.
 * @throws At the first collection whose `store` config `prepareStoreQuery` refuses.
 */
export const prepareStoreQueries = (
  collections: Record<string, DescribedCollection>,
  configs: CollectionConfig[],
  reach: Pick<StoreQueryInput, "blocks" | "maxDepth">
): Record<string, PreparedCollection> => {
  const prepared: Record<string, PreparedCollection> = {}

  for (const config of configs) {
    const collection = collections[config.slug]
    const storeQuery = prepareCollectionStoreQuery(
      collection,
      config,
      collections,
      reach
    )

    prepared[config.slug] = { ...collection, storeQuery }
  }

  return prepared
}
