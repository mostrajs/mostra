import { isPlainObject } from "./is-plain-object"
import { isPendingMediaValue } from "../../shared/media/pending-media-value"

/** A media field whose chosen files a save uploaded: its path under the document, and its new value. */
export type UploadedMediaField = {
  path: string
  value: unknown
}

/** A chosen file that failed to upload. */
export type FailedMediaFile = {
  /** The value its field still holds. */
  value: string
  /** What the upload threw. */
  error: unknown
}

/** A media field with files that failed to upload: its path under the document, and the files. */
export type FailedMediaField = {
  path: string
  files: FailedMediaFile[]
}

/** What uploading a document's chosen files did. */
export type MediaUploadOutcome = {
  /** The document's values, each uploaded file's stored value in place of its own. */
  documentValues: Record<string, unknown>
  /** The fields that now hold uploaded values, to keep in the form so a second save does not upload them again. */
  uploaded: UploadedMediaField[]
  /** The fields still holding a file that failed to upload, with the reason of each. */
  failed: FailedMediaField[]
}

/**
 * Uploads the chosen files of a document's media fields, its blocks' included at any depth, one after
 * another, and puts each file's stored value in place of the value it held in the form. A file that
 * fails keeps its value, and its field is reported with the error. The others are uploaded all the same.
 *
 * A chosen file is found by its value alone, so no config is needed to find the media fields.
 *
 * @param documentValues - The document's values, as the form holds them.
 * @param upload - Uploads the file a value holds and answers the value its field stores.
 * @returns The new values, the fields that changed, and the fields that failed.
 */
export const uploadPendingMedia = async (
  documentValues: Record<string, unknown>,
  upload: (value: string) => Promise<string>
): Promise<MediaUploadOutcome> => {
  const uploaded: UploadedMediaField[] = []
  const failed: FailedMediaField[] = []

  /**
   * Uploads one chosen file, keeping its value when the upload fails.
   *
   * @param value - The value its field holds.
   * @returns The value the field holds next, and the file when it failed.
   */
  const uploadValue = async (
    value: string
  ): Promise<{ value: string; failedFile?: FailedMediaFile }> => {
    try {
      return { value: await upload(value) }
    } catch (error) {
      return { value, failedFile: { value, error } }
    }
  }

  /**
   * Uploads the chosen files of an object's media fields and of the blocks it holds.
   *
   * @param owner - The document or a block.
   * @param path - Its path under the document.
   * @returns The object with the uploaded values.
   */
  const uploadOwnerMedia = async (
    owner: Record<string, unknown>,
    path: string[]
  ): Promise<Record<string, unknown>> => {
    const uploadedOwner: Record<string, unknown> = { ...owner }

    for (const [key, value] of Object.entries(owner)) {
      const fieldPath = [...path, key].join(".")

      if (isPendingMediaValue(value)) {
        const outcome = await uploadValue(value)

        uploadedOwner[key] = outcome.value
        if (outcome.failedFile) {
          failed.push({ path: fieldPath, files: [outcome.failedFile] })
        } else {
          uploaded.push({ path: fieldPath, value: outcome.value })
        }
      } else if (Array.isArray(value) && value.some(isPendingMediaValue)) {
        const outcomes: { value: unknown; failedFile?: FailedMediaFile }[] = []

        for (const item of value) {
          outcomes.push(
            isPendingMediaValue(item)
              ? await uploadValue(item)
              : { value: item }
          )
        }

        const failedFiles = outcomes.flatMap(
          ({ failedFile }) => failedFile ?? []
        )

        uploadedOwner[key] = outcomes.map((outcome) => outcome.value)
        uploaded.push({ path: fieldPath, value: uploadedOwner[key] })
        if (failedFiles.length) {
          failed.push({ path: fieldPath, files: failedFiles })
        }
      } else if (Array.isArray(value)) {
        const uploadedItems = []

        for (const [index, item] of value.entries()) {
          uploadedItems.push(
            isPlainObject(item)
              ? await uploadOwnerMedia(item, [...path, key, String(index)])
              : item
          )
        }

        uploadedOwner[key] = uploadedItems
      } else if (isPlainObject(value)) {
        uploadedOwner[key] = await uploadOwnerMedia(value, [...path, key])
      }
    }

    return uploadedOwner
  }

  const uploadedValues = await uploadOwnerMedia(documentValues, [])

  return { documentValues: uploadedValues, uploaded, failed }
}
