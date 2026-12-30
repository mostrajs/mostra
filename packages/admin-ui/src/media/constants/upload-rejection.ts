/** Why a chosen file is refused before its upload. */
export enum UploadRejection {
  /** The field does not accept its type. */
  TYPE = "type",
  /** It is over the source's size limit. */
  SIZE = "size",
}
