import type { AdminDocument } from "../../../../workflows/cms/types/admin-document"
import { useFreshRead } from "./use-fresh-read"
import { useSingletonDocuments } from "./use-singleton-documents"

/**
 * Reads the document of one singleton for a form. The form opens with what the server holds at that moment
 * and stays open while the document is read again.
 *
 * @param collectionSlug - The singleton's slug, or `undefined` while it is not known.
 * @param reopenCount - How many times the form asked to open anew. Each time it waits for the document again,
 * as after a first save that another editor was ahead of.
 * @returns The document, `null` before its first save and `undefined` while the form has to wait. Also the
 * first error of the requests.
 */
export const useSingletonDocument = (
  collectionSlug: string | undefined,
  reopenCount = 0
): {
  document: AdminDocument | null | undefined
  isError: boolean
  error: Error | null
} => {
  const { documents, isFresh, isError, error } = useSingletonDocuments(
    collectionSlug ? [collectionSlug] : []
  )
  const document = useFreshRead(
    collectionSlug && `${collectionSlug}-${reopenCount}`,
    collectionSlug ? documents?.[collectionSlug] : undefined,
    isFresh
  )

  return { document, isError, error }
}
