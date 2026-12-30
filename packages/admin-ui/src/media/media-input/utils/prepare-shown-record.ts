import type { MediaRecord } from "../../types/media-record"
import type { MediaReference } from "../../types/media-reference"

/**
 * Prepares the record a media field shows for its value. When the form has no record of the value, it is made
 * of the value itself, so the field still shows what it holds.
 *
 * @param findRecord - Finds a record that the form has.
 * @param reference - What the field stores.
 * @param value - The field's value.
 * @returns The record.
 */
export const prepareShownRecord = (
  findRecord: (
    reference: MediaReference,
    value: string
  ) => MediaRecord | undefined,
  reference: MediaReference,
  value: string
): MediaRecord =>
  findRecord(reference, value) ?? {
    id: value,
    url: reference === "url" ? value : "",
    filename: value,
  }
