import type { FailedMediaFile } from "../types/media-upload"

/**
 * Uploads one chosen file, and keeps its value when the upload fails.
 *
 * @param value - The value its field holds.
 * @param upload - Uploads the file a value holds and answers the value its field stores.
 * @returns The value the field holds next, and the file when it failed.
 */
export const uploadChosenFile = async (
  value: string,
  upload: (value: string) => Promise<string>
): Promise<{ value: string; failedFile?: FailedMediaFile }> => {
  try {
    return { value: await upload(value) }
  } catch (error) {
    return { value, failedFile: { value, error } }
  }
}
