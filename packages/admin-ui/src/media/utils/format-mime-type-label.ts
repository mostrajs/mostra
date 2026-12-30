import { MIME_TYPE_LABELS } from "../constants/mime-type-labels"

/**
 * Formats a MIME type as the short name of its format.
 *
 * @param mimeType - The MIME type, such as `image/jpeg`.
 * @returns Its label, such as `JPG`. An unknown type gives its subtype in capitals.
 */
export const formatMimeTypeLabel = (mimeType: string): string =>
  MIME_TYPE_LABELS[mimeType] ??
  (mimeType.split("/").pop() ?? mimeType).toUpperCase()
