import { isPendingMediaValue } from "../../shared/media/pending-media-value"
import type { FailedMediaFile, MediaUploadOutcome } from "../types/media-upload"
import { isPlainObject } from "./is-plain-object"
import { uploadChosenFile } from "./upload-chosen-file"

/** What the walk through a document carries: the upload, and the fields it changed or failed so far. */
type UploadContext = Pick<MediaUploadOutcome, "uploaded" | "failed"> & {
  upload: (value: string) => Promise<string>
}

/**
 * Uploads the file of a field that holds one.
 *
 * @param value - The value the field holds.
 * @param path - The field's path under the document.
 * @param context - The upload, and the fields it adds this one to.
 * @returns The value the field holds next.
 */
const uploadFileField = async (
  value: string,
  path: string,
  { upload, uploaded, failed }: UploadContext
): Promise<string> => {
  const outcome = await uploadChosenFile(value, upload)

  if (outcome.failedFile) {
    failed.push({ path, files: [outcome.failedFile] })
  } else {
    uploaded.push({ path, value: outcome.value })
  }

  return outcome.value
}

/**
 * Uploads the chosen files of a field that holds a list of files, one after another.
 *
 * @param values - The values the field holds, some of them of stored files.
 * @param path - The field's path under the document.
 * @param context - The upload, and the fields it adds this one to.
 * @returns The values the field holds next.
 */
const uploadFileListField = async (
  values: unknown[],
  path: string,
  { upload, uploaded, failed }: UploadContext
): Promise<unknown[]> => {
  const nextValues: unknown[] = []
  const failedFiles: FailedMediaFile[] = []

  for (const value of values) {
    if (!isPendingMediaValue(value)) {
      nextValues.push(value)
      continue
    }

    const outcome = await uploadChosenFile(value, upload)

    nextValues.push(outcome.value)
    if (outcome.failedFile) {
      failedFiles.push(outcome.failedFile)
    }
  }

  uploaded.push({ path, value: nextValues })
  if (failedFiles.length) {
    failed.push({ path, files: failedFiles })
  }

  return nextValues
}

/**
 * Uploads the chosen files of the objects in a list, such as blocks, one after another.
 *
 * @param items - The list's items.
 * @param path - The list's path under the document.
 * @param context - The upload, and the fields it changed or failed.
 * @returns The items with the uploaded values. One that is no object stays as it is.
 */
const uploadItemsMedia = async (
  items: unknown[],
  path: string,
  context: UploadContext
): Promise<unknown[]> => {
  const uploadedItems: unknown[] = []

  for (const [index, item] of items.entries()) {
    uploadedItems.push(
      isPlainObject(item)
        ? await uploadOwnerMedia(item, `${path}.${index}`, context)
        : item
    )
  }

  return uploadedItems
}

/**
 * Uploads the chosen files under one value of a document or a block: a file, a list of files, or the ones of
 * the blocks or the object it holds.
 *
 * @param value - The value.
 * @param path - Its path under the document.
 * @param context - The upload, and the fields it changed or failed.
 * @returns The value with the uploaded values, or as it is without chosen files.
 */
const uploadValueMedia = async (
  value: unknown,
  path: string,
  context: UploadContext
): Promise<unknown> => {
  if (isPendingMediaValue(value)) {
    return uploadFileField(value, path, context)
  }

  if (Array.isArray(value)) {
    return value.some(isPendingMediaValue)
      ? uploadFileListField(value, path, context)
      : uploadItemsMedia(value, path, context)
  }

  return isPlainObject(value) ? uploadOwnerMedia(value, path, context) : value
}

/**
 * Uploads the chosen files of an object's media fields and of the blocks it holds.
 *
 * @param owner - The document, a block or another object of values.
 * @param ownerPath - Its path under the document, `null` for the document itself.
 * @param context - The upload, and the fields it changed or failed.
 * @returns The object with the uploaded values.
 */
const uploadOwnerMedia = async (
  owner: Record<string, unknown>,
  ownerPath: string | null,
  context: UploadContext
): Promise<Record<string, unknown>> => {
  const uploadedOwner: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(owner)) {
    const path = ownerPath === null ? key : `${ownerPath}.${key}`

    uploadedOwner[key] = await uploadValueMedia(value, path, context)
  }

  return uploadedOwner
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
  const context: UploadContext = { upload, uploaded: [], failed: [] }
  const uploadedValues = await uploadOwnerMedia(documentValues, null, context)

  return {
    documentValues: uploadedValues,
    uploaded: context.uploaded,
    failed: context.failed,
  }
}
