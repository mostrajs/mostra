import type { RegistryField } from "../../../field/types/field"
import type { MediaRecords } from "../../types/media-read"
import { listHeldValues } from "./list-held-values"
import { findMediaRecord } from "./find-media-record"
import type { Media } from "../../../media-provider/types/media"

/**
 * Puts each media field's record in place of its value in a copy of the document or the block that
 * holds it. A field holding `null` or nothing stays as it is; a single field holding a value no record
 * matches, an empty text included, answers `null`, and a list leaves such values out.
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
): Record<string, unknown> => ({
  ...owner,
  ...Object.fromEntries(
    fields
      .filter(({ name }) => owner[name] !== null && owner[name] !== undefined)
      .map((field) => {
        const values = listHeldValues(owner[field.name])

        return [
          field.name,
          field.multiple
            ? values
                .map((value) => findMediaRecord(records, field.stores!, value))
                .filter((record): record is Media => record !== undefined)
            : (findMediaRecord(records, field.stores!, values[0]) ?? null),
        ]
      })
  ),
})
