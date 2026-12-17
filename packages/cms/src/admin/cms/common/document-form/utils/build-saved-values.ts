import { mapUploadedMedia } from "./map-uploaded-media"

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
