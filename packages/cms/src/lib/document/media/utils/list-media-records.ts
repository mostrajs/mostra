import type { Media, MediaStore } from "../../../media-provider/types/media"
import type { MediaRecords } from "../../types/media-read"
import { findMediaRecord } from "./find-media-record"

/**
 * Lists the records the stored values of a field name. A value without a record is left out.
 *
 * @param records - The records a read found.
 * @param store - What the values are: ids or URLs.
 * @param values - The stored values.
 * @returns The records, in the order of the values.
 */
export const listMediaRecords = (
  records: MediaRecords,
  store: MediaStore,
  values: string[]
): Media[] =>
  values
    .map((value) => findMediaRecord(records, store, value))
    .filter((record) => record !== undefined)
