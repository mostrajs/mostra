import { isPendingMediaValue } from "../../../../components/media/utils/pending-media-value"

/**
 * Picks the uploaded files of a field's value: the chosen files not uploaded yet are left out, as the
 * server cannot find them and the save uploads them first.
 *
 * @param value - A field's value.
 * @returns The value without chosen files, `null` for a field with only one.
 */
export const pickUploadedMedia = (value: unknown): unknown => {
  if (isPendingMediaValue(value)) {
    return null
  }

  return Array.isArray(value)
    ? value.filter((element) => !isPendingMediaValue(element))
    : value
}
