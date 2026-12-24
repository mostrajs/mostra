import { useQueries } from "@tanstack/react-query"
import {
  buildDocumentListQuery,
  buildDocumentQuery,
} from "../../../hooks/api/documents/documents"
import type { AdminDocument } from "../../../../workflows/cms/types/admin-document"

/** A singleton holds one document at most, so one row says whether it exists and which it is. */
const SINGLETON_QUERY = { limit: 1, offset: 0 }

/**
 * Reads the documents of several singletons: each one's id from its documents list, then the document
 * itself, which answers its media as records. The queries share their cache entries with the single
 * reads of `useDocuments` and `useDocument`.
 *
 * @param singletonSlugs - The singletons' slugs.
 * @returns Each singleton's document by slug, `null` before its first save, or `undefined` while any loads.
 * Also whether all of them were read since the component opened, not taken from the query cache, and the
 * first error of the requests.
 */
export const useSingletonDocuments = (
  singletonSlugs: string[]
): {
  documents: Record<string, AdminDocument | null> | undefined
  isFresh: boolean
  isError: boolean
  error: Error | null
} => {
  const listQueries = useQueries({
    queries: singletonSlugs.map((singletonSlug) =>
      buildDocumentListQuery(singletonSlug, SINGLETON_QUERY)
    ),
  })
  const ids = listQueries.map((listQuery) => listQuery.data?.documents[0]?.id)
  const documentQueries = useQueries({
    queries: singletonSlugs.map((singletonSlug, index) => ({
      ...buildDocumentQuery(singletonSlug, ids[index] ?? ""),
      enabled: Boolean(ids[index]),
    })),
  })
  const failedQuery = [...listQueries, ...documentQueries].find(
    (query) => query.isError
  )
  const isLoaded = listQueries.every(
    (listQuery, index) =>
      listQuery.data &&
      (!ids[index] || documentQueries[index].data !== undefined)
  )
  const isFresh = listQueries.every(
    (listQuery, index) =>
      listQuery.isFetchedAfterMount &&
      (!ids[index] || documentQueries[index].isFetchedAfterMount)
  )

  return {
    documents: isLoaded
      ? Object.fromEntries(
          singletonSlugs.map((singletonSlug, index) => [
            singletonSlug,
            ids[index] ? documentQueries[index].data!.document : null,
          ])
        )
      : undefined,
    isFresh,
    isError: Boolean(failedQuery),
    error: failedQuery?.error ?? null,
  }
}
