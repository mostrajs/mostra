import { isPendingMediaValue } from "../../../shared/media/pending-media-value"
import type { MediaRecord } from "../../types/media-record"
import type { MediaReference } from "../../types/media-reference"

/**
 * Gets the value a media field holds for a record: its `id` or `url`, as the field stores, or the file's own
 * value for a chosen file not uploaded yet.
 *
 * @param media - The record.
 * @param reference - What the field stores.
 * @returns The value.
 */
export const getFieldValue = (
  media: MediaRecord,
  reference: MediaReference
): string => (isPendingMediaValue(media.id) ? media.id : media[reference])
