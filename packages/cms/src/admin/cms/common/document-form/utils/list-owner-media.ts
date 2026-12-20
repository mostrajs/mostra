import { type Field, isMediaField } from "../../../../../lib/field/admin-shared"
import type { Media } from "../../../../../lib/media-provider/admin-shared"
import { isMediaRecord } from "./is-media-record"

/**
 * Lists the media records in the fields of a document or of one block.
 *
 * @param owner - The document or the block.
 * @param fields - Its fields.
 * @returns The records.
 */
export const listOwnerMedia = (
  owner: Record<string, unknown>,
  fields: Field[]
): Media[] =>
  fields
    .filter(isMediaField)
    .flatMap(({ name }) => owner[name])
    .filter(isMediaRecord)
