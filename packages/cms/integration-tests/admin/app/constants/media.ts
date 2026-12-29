/** The largest file the media provider of the test app takes, in bytes: 100 KB. */
export const MAX_FILE_SIZE = 100 * 1024

/**
 * The types the media provider takes. The gallery of a post takes a PDF too, so the server refuses a file that
 * the field accepts.
 */
export const PROVIDER_MIME_TYPES = ["image/*"]
