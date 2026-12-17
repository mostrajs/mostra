import type { Media, MediaStore } from "../../../media-provider/types/media"
import type { MediaRecords } from "../../types/media-read"

/**
 * Finds the record a stored value names.
 *
 * @param records - The records a read found.
 * @param store - What the value is: an id or a URL.
 * @param value - The stored value; none for a field that holds no value.
 * @returns The record, or `undefined` when the read found none.
 */
export const findMediaRecord = (
  records: MediaRecords,
  store: MediaStore,
  value: string | undefined
): Media | undefined => records[store].find((record) => record[store] === value)
