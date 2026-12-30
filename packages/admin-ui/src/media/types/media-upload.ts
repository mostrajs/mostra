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
