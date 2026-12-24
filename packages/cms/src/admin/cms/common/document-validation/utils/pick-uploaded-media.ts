import { isPendingMediaValue } from "../../../../components/media/utils/pending-media-value"

/**
 * Leaves out the chosen files not uploaded yet, as the server cannot find them and the save uploads
 * them first.
 *
 * @param value - A field's value.
 * @returns The value without chosen files, `null` for a field with only one.
 */
export const omitPendingMedia = (value: unknown): unknown => {
  if (isPendingMediaValue(value)) {
    return null
  }

  return Array.isArray(value)
    ? value.filter((item) => !isPendingMediaValue(item))
    : value
}
