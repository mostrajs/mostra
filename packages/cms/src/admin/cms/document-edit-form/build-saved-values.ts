import { isPendingMediaValue } from "../../components/media/utils/pending-media-value"

/**
 * Puts the stored value of each uploaded file in place of the chosen one, at any depth.
 *
 * @param submitted - A value as the form held it when the editor saved.
 * @param sent - The same value as the save sent it.
 * @returns The value as the form holds it once saved.
 */
const mapUploadedMedia = (submitted: unknown, sent: unknown): unknown => {
  if (isPendingMediaValue(submitted)) {
    return sent
  }

  if (Array.isArray(submitted) && Array.isArray(sent)) {
    return submitted.map((item, index) => mapUploadedMedia(item, sent[index]))
  }

  if (
    submitted &&
    sent &&
    typeof submitted === "object" &&
    Object.getPrototypeOf(submitted) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(submitted).map(([key, value]) => [
        key,
        mapUploadedMedia(value, (sent as Record<string, unknown>)[key]),
      ])
    )
  }

  return submitted
}

/**
 * Builds the values a form compares the editor's next changes with after a save. They are those the save
 * sent, in the form's own shape, over the ones saved before. The form is locked while the save runs, but a
 * host's component may still write into it, and such a value stays a change.
 *
 * @param savedValues - The values the form opened with or last saved.
 * @param submitted - The form's values when the editor saved.
 * @param sent - The values the save sent, the chosen files uploaded.
 * @returns The saved values.
 */
export const buildSavedValues = (
  savedValues: Record<string, unknown>,
  submitted: Record<string, unknown>,
  sent: Record<string, unknown>
): Record<string, unknown> => ({
  ...savedValues,
  ...Object.fromEntries(
    Object.entries(submitted)
      .filter(([name]) => name in sent)
      .map(([name, value]) => [name, mapUploadedMedia(value, sent[name])])
  ),
})
