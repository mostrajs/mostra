import type {
  FieldPath,
  FieldValues,
  PathValue,
  UseFormReturn,
} from "react-hook-form"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import type { MediaRecordStore } from "./use-media-record-store"
import { formatErrorReason } from "../utils/format-error-reason"
import { uploadPendingMedia } from "../utils/upload-pending-media"
import type { FailedMediaFile } from "../types/media-upload"
import type { MediaRecord } from "../types/media-record"

type UsePendingMediaUploadInput<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  /** The form path the uploaded values sit under, such as `document`. */
  basePath: string
  /** The form's media store, which holds the chosen files. */
  records: MediaRecordStore
  /** Uploads one file to the form's media source and answers its record. */
  upload: (file: File) => Promise<MediaRecord>
}

/**
 * Uploads a form's chosen files when it is saved, before the form sends its values. Each uploaded file's
 * stored value goes into the form, so a save that fails afterwards does not upload it again. A file that
 * fails marks its field with the file's name and the reason, and stops the save. The form calls it in its
 * own submit.
 *
 * @param input - The form, the path its values sit under, its media store, and the upload.
 * @returns The upload, answering the values to send or `undefined` when a file failed.
 */
export const usePendingMediaUpload = <TValues extends FieldValues>({
  form,
  basePath,
  records,
  upload,
}: UsePendingMediaUploadInput<TValues>) => {
  const { t } = useManagerFormFieldsTranslation()

  /**
   * Uploads the file a value holds, keeps its record for the pickers, and answers what its field stores.
   *
   * @param value - The value the field holds for the chosen file.
   * @returns The record's `id` or `url`, as the field stores.
   */
  const uploadHeldFile = async (value: string): Promise<string> => {
    const { file, reference } = records.findPending(value)!
    const media = await upload(file)

    records.add(media)

    return media[reference]
  }

  /**
   * Writes why a chosen file failed to upload, with its name, as a list may hold several files.
   *
   * @param failedFile - The file's value and what its upload threw.
   * @returns The message.
   */
  const formatUploadError = ({ value, error }: FailedMediaFile): string => {
    const name = records.findPending(value)?.file.name
    const reason = formatErrorReason(error)

    return reason
      ? t("media.picker.uploadRefused", { name, reason })
      : t("media.picker.uploadFailed", { name })
  }

  /**
   * Uploads the chosen files among the values under the form path. An uploaded file leaves the store only
   * once the form has its new value, so its field shows its name and its preview until then. The first
   * field with a failed file gets the focus.
   *
   * @param documentValues - The values, as the form holds them.
   * @returns The values to send, or `undefined` when a file failed.
   */
  const uploadPending = async (
    documentValues: Record<string, unknown>
  ): Promise<Record<string, unknown> | undefined> => {
    const uploadedFiles: string[] = []
    const mediaUpload = await uploadPendingMedia(
      documentValues,
      async (value) => {
        const storedValue = await uploadHeldFile(value)
        uploadedFiles.push(value)

        return storedValue
      }
    )

    for (const { path, value } of mediaUpload.uploaded) {
      form.setValue(
        `${basePath}.${path}` as FieldPath<TValues>,
        value as PathValue<TValues, FieldPath<TValues>>,
        { shouldDirty: true }
      )
    }

    uploadedFiles.forEach(records.dropPending)

    for (const [index, { path, files }] of mediaUpload.failed.entries()) {
      form.setError(
        `${basePath}.${path}` as FieldPath<TValues>,
        {
          type: "upload",
          message: files.map(formatUploadError).join(" "),
        },
        { shouldFocus: index === 0 }
      )
    }

    return mediaUpload.failed.length ? undefined : mediaUpload.documentValues
  }

  return { uploadPending }
}
