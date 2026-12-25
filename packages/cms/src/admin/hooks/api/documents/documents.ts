import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import type { ListCmsDocumentsInput } from "../../../../workflows/cms/steps/list-cms-documents"
import { sdk } from "../../../lib/client"
import { queryKeysFactory } from "../../../lib/query-key-factory"
import { collectionsQueryKeys } from "../collections/collections"
import { DOCUMENT_ACTION_KEY } from "./constants/document-action"
import {
  type DocumentError,
  DocumentUpdateAction,
} from "../../../../lib/document/admin-shared"
import type { CmsVersionRecord } from "../../../../workflows/cms/types/version-record"
import type {
  AdminDocumentRead,
  AdminListedDocument,
} from "../../../../workflows/cms/types/admin-document"

export type AdminDocumentsQuery = Omit<
  ListCmsDocumentsInput,
  "collection" | "status"
> & {
  /** The documents of these ids alone. */
  id?: string[]
  /** The documents in this status alone. */
  mostra_status?: ListCmsDocumentsInput["status"]
}

export type AdminDocumentsResponse = {
  documents: AdminListedDocument[]
  count: number
  limit: number
  offset: number
}

/** A document's row and its latest version, apart. */
export type AdminDocumentResponse = AdminDocumentRead

export type AdminDocumentErrorsResponse = {
  errors: DocumentError[]
}

export type AdminDocumentVersionsResponse = {
  versions: CmsVersionRecord[]
  count: number
  limit: number
  offset: number
}

export const documentVersionsQueryKeys = queryKeysFactory<
  "cms_document_versions",
  { id: string; limit: number }
>("cms_document_versions")

export const documentErrorsQueryKeys = queryKeysFactory<
  "cms_document_errors",
  { collection: string; document: Record<string, unknown>; id?: string }
>("cms_document_errors")

/**
 * How long an answer about documents counts as fresh, in milliseconds. Colleagues edit the same documents,
 * so every page reads them again when it opens, where the dashboard's default is to wait.
 */
const DOCUMENTS_STALE_TIME = 0

export const documentsQueryKeys = queryKeysFactory<
  "cms_documents",
  AdminDocumentsQuery & { collection: string }
>("cms_documents")

/**
 * Builds the query of one page of a collection's documents, which `useDocuments` and a hook reading
 * several collections at once share, so they share its cache entry.
 *
 * @param collection - The collection's slug.
 * @param query - Search, status, order and the page.
 * @returns The query's options for `GET /admin/cms/collections/:collection/documents`.
 */
export const buildDocumentListQuery = (
  collection: string,
  query: AdminDocumentsQuery
) =>
  queryOptions({
    queryKey: documentsQueryKeys.list({ collection, ...query }),
    queryFn: () =>
      sdk.client.fetch<AdminDocumentsResponse>(
        `/admin/cms/collections/${collection}/documents`,
        { query }
      ),
    staleTime: DOCUMENTS_STALE_TIME,
  })

/**
 * Builds the query of one document of a collection, which `useDocument` and a hook reading several
 * documents at once share.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @returns The query's options for `GET /admin/cms/collections/:collection/documents/:id`.
 */
export const buildDocumentQuery = (collection: string, id: string) =>
  queryOptions({
    queryKey: documentsQueryKeys.detail(id),
    queryFn: () =>
      sdk.client.fetch<AdminDocumentResponse>(
        `/admin/cms/collections/${collection}/documents/${id}`
      ),
    staleTime: DOCUMENTS_STALE_TIME,
  })

/**
 * Reads one page of a collection's documents.
 *
 * @param collection - The collection's slug.
 * @param query - Search, status, order and the page.
 * @returns The query of `GET /admin/cms/collections/:collection/documents`, keeping the previous page
 * while the next one loads.
 */
export const useDocuments = (collection: string, query: AdminDocumentsQuery) =>
  useQuery({
    ...buildDocumentListQuery(collection, query),
    placeholderData: keepPreviousData,
  })

/**
 * Reads one document of a collection.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param options - `enabled: false` waits, for a caller that does not know the id yet.
 * @returns The query of `GET /admin/cms/collections/:collection/documents/:id`.
 */
export const useDocument = (
  collection: string,
  id: string,
  options: { enabled?: boolean } = {}
) =>
  useQuery({ ...buildDocumentQuery(collection, id), enabled: options.enabled })

/**
 * Creates a draft document of a collection.
 *
 * On success the answer is kept as the document's own read, so a page already open shows the document
 * without waiting. A form that opens later still reads it again. The document lists are read again, and so
 * is the collection list, whose counts changed.
 *
 * @param collection - The collection's slug.
 * @returns The mutation of `POST /admin/cms/collections/:collection/documents`.
 */
export const useCreateDocument = (collection: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: DOCUMENT_ACTION_KEY,
    mutationFn: (document: Record<string, unknown>) =>
      sdk.client.fetch<AdminDocumentResponse>(
        `/admin/cms/collections/${collection}/documents`,
        { method: "POST", body: document }
      ),
    onSuccess: (response) => {
      queryClient.setQueryData(
        documentsQueryKeys.detail(response.document.id),
        response
      )
      queryClient.invalidateQueries({ queryKey: documentsQueryKeys.lists() })
      queryClient.invalidateQueries({
        queryKey: collectionsQueryKeys.lists(),
      })
    },
  })
}

/**
 * Saves changes to a document of a collection.
 *
 * On success the document and the document lists are read again.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @returns The mutation of `POST /admin/cms/collections/:collection/documents/:id`.
 */
export const useUpdateDocument = (collection: string, id: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: DOCUMENT_ACTION_KEY,
    mutationFn: (document: Record<string, unknown>) =>
      sdk.client.fetch<AdminDocumentResponse>(
        `/admin/cms/collections/${collection}/documents/${id}`,
        { method: "POST", body: document }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: documentsQueryKeys.detail(id),
      })
      queryClient.invalidateQueries({
        queryKey: documentVersionsQueryKeys.lists(),
      })
      queryClient.invalidateQueries({ queryKey: documentsQueryKeys.lists() })
    },
  })
}

/**
 * Publishes a document's latest version, or turns a published document back into a draft.
 *
 * On success the document and the document lists are read again.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param action - `PUBLISH` or `UNPUBLISH`.
 * @returns The mutation of `POST /admin/cms/collections/:collection/documents/:id/<action>`.
 */
export const useDocumentStatusChange = (
  collection: string,
  id: string,
  action: DocumentUpdateAction.PUBLISH | DocumentUpdateAction.UNPUBLISH
) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: DOCUMENT_ACTION_KEY,
    mutationFn: (body: { mostra_base_version?: number | null } = {}) =>
      sdk.client.fetch<AdminDocumentResponse>(
        `/admin/cms/collections/${collection}/documents/${id}/${action}`,
        { method: "POST", body }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: documentsQueryKeys.detail(id),
      })
      queryClient.invalidateQueries({
        queryKey: documentVersionsQueryKeys.lists(),
      })
      queryClient.invalidateQueries({ queryKey: documentsQueryKeys.lists() })
    },
  })
}

/**
 * Reads a document again, as after a colleague saved a newer version. A document that does not exist
 * yet, a singleton's before its first save, is found again through the document lists.
 *
 * @param id - The document's id, left out before the document exists.
 * @returns A function that marks the document's query stale, or the lists', so the page reads it again.
 */
export const useRefreshDocument = (id?: string) => {
  const queryClient = useQueryClient()

  return () =>
    queryClient.invalidateQueries({
      queryKey: id ? documentsQueryKeys.detail(id) : documentsQueryKeys.lists(),
    })
}

/**
 * Deletes a document of a collection, the one whose id the mutation is given, so one hook serves every
 * row of a table.
 *
 * On success the document lists are read again, and so is the collection list, whose counts changed.
 * The document's own query is left alone: its page leaves it, and a table never reads it.
 *
 * @param collection - The collection's slug.
 * @returns The mutation of `DELETE /admin/cms/collections/:collection/documents/:id`, run with the
 * document's id.
 */
export const useDeleteDocument = (collection: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: DOCUMENT_ACTION_KEY,
    mutationFn: (id: string) =>
      sdk.client.fetch<{ id: string; object: string; deleted: boolean }>(
        `/admin/cms/collections/${collection}/documents/${id}`,
        { method: "DELETE" }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentsQueryKeys.lists() })
      queryClient.invalidateQueries({
        queryKey: collectionsQueryKeys.lists(),
      })
    },
  })
}

/**
 * Checks a document as a save would, without writing it, through the server's rules - the fields'
 * `validation` schemas among them.
 *
 * @param collection - The collection's slug.
 * @param document - The document's values; nothing is sent while it is `undefined`.
 * @param id - The document being edited, whose own unique values are not taken.
 * @returns The query of `POST /admin/cms/collections/:collection/validate`.
 */
export const useDocumentErrors = (
  collection: string,
  document: Record<string, unknown> | undefined,
  id?: string
) =>
  useQuery({
    queryKey: documentErrorsQueryKeys.list({
      collection,
      document: document ?? {},
      id,
    }),
    queryFn: () =>
      sdk.client.fetch<AdminDocumentErrorsResponse>(
        `/admin/cms/collections/${collection}/validate`,
        { method: "POST", body: document, query: { id } }
      ),
    enabled: document !== undefined,
    // Each check is for the values typed at that moment; an earlier one is not worth keeping.
    gcTime: 0,
  })

/**
 * Reads the newest versions of a document, without their snapshots.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param limit - How many of the newest versions to read.
 * @returns The query of `GET /admin/cms/collections/:collection/documents/:id/versions`.
 */
export const useDocumentVersions = (
  collection: string,
  id: string,
  limit: number
) =>
  useQuery({
    queryKey: documentVersionsQueryKeys.list({ id, limit }),
    queryFn: () =>
      sdk.client.fetch<AdminDocumentVersionsResponse>(
        `/admin/cms/collections/${collection}/documents/${id}/versions`,
        { query: { limit } }
      ),
    placeholderData: keepPreviousData,
  })

/**
 * Reads one version of a document with its snapshot.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param versionId - The version's id; nothing is read without one.
 * @returns The query of `GET /admin/cms/collections/:collection/documents/:id/versions/:version_id`.
 */
export const useDocumentVersion = (
  collection: string,
  id: string,
  versionId: string | undefined
) =>
  useQuery({
    queryKey: documentVersionsQueryKeys.detail(versionId ?? ""),
    queryFn: () =>
      sdk.client.fetch<{ version: CmsVersionRecord }>(
        `/admin/cms/collections/${collection}/documents/${id}/versions/${versionId}`
      ),
    enabled: Boolean(versionId),
  })

/**
 * Restores a version as the document's latest, or discards a published document's draft.
 *
 * On success the answer is kept as the document's read, so a form opened anew has its values at once. The
 * history and the document lists are read again.
 *
 * @param collection - The collection's slug.
 * @param id - The document's id.
 * @param action - `RESTORE` or `DISCARD`.
 * @param versionId - The version a restore makes the latest; unused by a discard.
 * @returns The mutation of `POST /admin/cms/collections/:collection/documents/:id/versions/<version id>/restore`,
 * or of `.../:id/discard`.
 */
export const useDocumentVersionAction = (
  collection: string,
  id: string,
  action: DocumentUpdateAction.RESTORE | DocumentUpdateAction.DISCARD,
  versionId?: string
) => {
  const queryClient = useQueryClient()
  const path =
    action === DocumentUpdateAction.RESTORE
      ? `versions/${versionId}/${action}`
      : action

  return useMutation({
    mutationKey: DOCUMENT_ACTION_KEY,
    mutationFn: (body: { mostra_base_version: number | null }) =>
      sdk.client.fetch<AdminDocumentResponse>(
        `/admin/cms/collections/${collection}/documents/${id}/${path}`,
        { method: "POST", body }
      ),
    onSuccess: (response) => {
      queryClient.setQueryData(documentsQueryKeys.detail(id), response)
      queryClient.invalidateQueries({
        queryKey: documentVersionsQueryKeys.lists(),
      })
      queryClient.invalidateQueries({ queryKey: documentsQueryKeys.lists() })
    },
  })
}
