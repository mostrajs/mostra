import type { Media, MediaReference } from "../../../media-provider"
import type { MediaRecords } from "../../types/document-read"

/**
 * Finds the record a stored value names.
 *
 * @param records - The records a read found.
 * @param reference - What the value is: an id or a URL.
 * @param value - The stored value, or nothing for a field without one.
 * @returns The record, or `undefined` when the read found none.
 */
export const findMediaRecord = (
  records: MediaRecords,
  reference: MediaReference,
  value: string | undefined
): Media | undefined =>
  records[reference].find((record) => record[reference] === value)
