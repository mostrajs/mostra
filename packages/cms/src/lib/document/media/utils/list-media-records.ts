import type { Media, MediaReference } from "../../../media-provider"
import type { MediaRecords } from "../../types/document-read"
import { findMediaRecord } from "./find-media-record"

/**
 * Lists the records the stored values of a field name. A value without a record is left out.
 *
 * @param records - The records a read found.
 * @param reference - What the values are: ids or URLs.
 * @param values - The stored values.
 * @returns The records, in the order of the values.
 */
export const listMediaRecords = (
  records: MediaRecords,
  reference: MediaReference,
  values: string[]
): Media[] =>
  values
    .map((value) => findMediaRecord(records, reference, value))
    .filter((record) => record !== undefined)
