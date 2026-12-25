import { useCallback } from "react"
import {
  type AdminCollectionsResponse,
  useCollections,
} from "./api/collections/collections"
import { usePrepareCollectionList } from "./use-prepare-collection-list"

/**
 * Reads one route of the Admin and the collections its page shows from the collection list, which
 * shares its cache with `useTranslatedCollections`, the config's texts translated in the Admin's language.
 *
 * @param slug - The route's slug, from the URL.
 * @returns The query, whose data is the route and its collections in the route's order, or `undefined`
 * for a slug no route has.
 */
export const useRoute = (slug: string) => {
  const prepareList = usePrepareCollectionList()
  const select = useCallback(
    (response: AdminCollectionsResponse) => {
      const collectionList = prepareList(response)
      const route = collectionList.routes.find(
        (candidate) => candidate.slug === slug
      )

      return (
        route && {
          route,
          collections: route.collections.flatMap(({ collection }) =>
            collectionList.collections.filter(({ slug }) => slug === collection)
          ),
        }
      )
    },
    [prepareList, slug]
  )

  return useCollections({ select })
}
