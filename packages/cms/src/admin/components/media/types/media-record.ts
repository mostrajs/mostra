/** What a media field's value names a record by: its id or its URL. */
export type MediaFieldStore = "id" | "url"

/** A file as a media source answers it. */
export type MediaRecord = {
  id: string
  url: string
  filename?: string
  mime_type?: string
  /** The file's size in bytes. */
  size?: number
  thumbnail_url?: string
}
