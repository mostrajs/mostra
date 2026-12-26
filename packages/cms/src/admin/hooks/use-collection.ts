import { useCallback } from "react"
import {
  type AdminCollectionsResponse,
  useCollections,
} from "./api/collections/collections"
import { usePrepareCollectionList } from "./use-prepare-collection-list"

/**
 * Reads one registered collection from the collection list, which shares its cache with
 * `useTranslatedCollections`, the config's texts translated in the Admin's language.
 *
 * @param slug - The collection's slug.
 * @returns The query, whose data is the collection, or `undefined` for an unknown slug.
 */
export const useCollection = (slug: string) => {
  const prepareList = usePrepareCollectionList()
  const select = useCallback(
    (response: AdminCollectionsResponse) =>
      prepareList(response).collections.find(
        (collection) => collection.slug === slug
      ),
    [prepareList, slug]
  )

  return useCollections({ select })
}
