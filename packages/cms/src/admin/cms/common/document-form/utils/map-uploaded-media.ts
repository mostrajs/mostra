import { isPlainObject } from "../../../../../shared/object/is-plain-object"
import { isPendingMediaValue } from "../../../../components/media/utils/pending-media-value"

/**
 * Puts the stored value of each uploaded file in place of the chosen one, at any depth.
 *
 * @param submitted - A value as the form had it when the editor saved.
 * @param sent - The same value as the save sent it.
 * @returns The value as the form has it once saved.
 */
export const mapUploadedMedia = (
  submitted: unknown,
  sent: unknown
): unknown => {
  if (isPendingMediaValue(submitted)) {
    return sent
  }

  if (Array.isArray(submitted) && Array.isArray(sent)) {
    return submitted.map((item, index) => mapUploadedMedia(item, sent[index]))
  }

  if (isPlainObject(submitted) && sent) {
    return Object.fromEntries(
      Object.entries(submitted).map(([key, value]) => [
        key,
        mapUploadedMedia(value, (sent as Record<string, unknown>)[key]),
      ])
    )
  }

  return submitted
}
