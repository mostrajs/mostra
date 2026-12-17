import type { RegistryField } from "../../../field/types/field"
import type { MediaRecords } from "../../types/media-read"
import { listHeldValues } from "./list-held-values"
import { findMediaRecord } from "./find-media-record"
import { listMediaRecords } from "./list-media-records"

/**
 * Puts each media field's record in place of its value in a copy of the document or the block. A field with
 * `null` or nothing stays as it is. A field of one file gets `null` when no record matches its value, an
 * empty text included. A field of several files leaves such values out.
 *
 * @param owner - The document or the block.
 * @param fields - Its media fields.
 * @param records - The records found.
 * @returns The copy.
 */
export const mapFieldRecords = (
  owner: Record<string, unknown>,
  fields: RegistryField[],
  records: MediaRecords
): Record<string, unknown> => {
  const copy = { ...owner }

  for (const { name, multiple, stores } of fields) {
    const value = owner[name]

    if (value === null || value === undefined) {
      continue
    }

    const values = listHeldValues(value)

    copy[name] = multiple
      ? listMediaRecords(records, stores!, values)
      : (findMediaRecord(records, stores!, values[0]) ?? null)
  }

  return copy
}
