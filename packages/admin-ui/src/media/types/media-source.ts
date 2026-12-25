import type { MediaRecord } from "./media-record"

/** One page of a library search. */
type MediaListQuery = {
  q?: string
  /** The MIME types to keep; any type when left out. */
  mime_type?: string[]
  limit: number
  offset: number
}

/** One page of a library search, with the number of records it matches. */
type MediaListPage = {
  media: MediaRecord[]
  count: number
}

/** What a library page reads: its records, and whether it is loading or failed. */
type MediaListResult = {
  data?: MediaListPage
  isPending: boolean
  error: unknown
}

/**
 * Where a form's media fields take their files from. The form builds it from its own backend and hands
 * it to `MediaFieldsProvider`.
 */
export type MediaSource = {
  /** The largest file the source takes, in bytes. */
  maxFileSize: number
  /** Whether the library can be searched; without it a field offers upload only. */
  searchable: boolean
  /** How many records a library page shows. */
  pageSize: number
  /** A hook that reads one page of the library. */
  useList: (query: MediaListQuery) => MediaListResult
}
