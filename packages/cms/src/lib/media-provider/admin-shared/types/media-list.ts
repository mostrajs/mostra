import type { Media } from "./media"
/** A search of a provider's records. */
export type MediaListQuery = {
  q?: string
  /** The MIME types to keep, exact or `type/*`; any type when left out. */
  mime_type?: string[]
  limit: number
  offset: number
}

/** One page of a search, with the number of records it matches. */
export type MediaList = {
  media: Media[]
  count: number
}
