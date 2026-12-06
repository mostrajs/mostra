/** What a media field's column holds for a record: its id or its URL. */
export type MediaStore = "id" | "url"

/**
 * A media record as a provider answers it. `id` and `url` are always there; the rest when the
 * provider knows it, and a provider may add keys of its own, which the store API returns too.
 */
export type Media = {
  id: string
  url: string
  filename?: string
  mime_type?: string
  /** The file's size in bytes. */
  size?: number
  thumbnail_url?: string
  [key: string]: unknown
}

/** A file the Admin uploads, as the upload route read it. */
export type MediaUpload = {
  filename: string
  mimeType: string
  content: Buffer
}
