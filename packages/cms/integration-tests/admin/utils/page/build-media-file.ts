/** What a test changes of a file it chooses. */
export type MediaFileOptions = {
  /** Its MIME type, a PNG when left out. */
  mimeType?: string
  /** Its size in bytes, a few when left out. */
  size?: number
}

/**
 * Builds a file for the browser's file dialog or for an upload through the API.
 *
 * @param filename - The file's name.
 * @param options - Its type and size.
 * @returns The file, as Playwright takes it.
 */
export const buildMediaFile = (
  filename: string,
  { mimeType = "image/png", size }: MediaFileOptions = {}
) => ({
  name: filename,
  mimeType,
  buffer:
    size === undefined
      ? Buffer.from(`The content of ${filename}`)
      : Buffer.alloc(size),
})
