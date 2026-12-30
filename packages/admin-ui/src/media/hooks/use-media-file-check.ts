import { toast } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import { UploadRejection } from "../constants/upload-rejection"
import { splitChosenFiles } from "../utils/split-chosen-files"
import { formatFileSize } from "../utils/format-file-size"
import { formatAcceptedTypes } from "../utils/format-accepted-types"

/**
 * Checks the files chosen in a media field against its types and the source's limit, and explains
 * the refused ones in a toast for each reason. Every way of choosing a file goes through it: the drop zone, a
 * browse and a replacement. Nothing is uploaded here, as the form uploads its chosen files when it is saved.
 *
 * @param accept - The MIME types the field accepts, any type when empty.
 * @param maxFileSize - The largest file the media source takes, in bytes.
 * @param onAccepted - Called with the files that passed the checks, when there are any.
 * @returns The handlers for one chosen file and for several.
 */
export const useMediaFileCheck = (
  accept: string[],
  maxFileSize: number,
  onAccepted: (files: File[]) => void
) => {
  const { t } = useManagerFormFieldsTranslation()

  /**
   * Explains in a toast why files were refused.
   *
   * @param rejection - The reason.
   */
  const showRejection = (rejection: UploadRejection) =>
    toast.error(
      rejection === UploadRejection.TYPE
        ? t("media.picker.wrongType", {
            formats: formatAcceptedTypes(accept, t),
          })
        : t("media.picker.tooLarge", {
            max: formatFileSize(maxFileSize),
          })
    )

  /**
   * Hands on the chosen files that pass the checks, and explains why the others were refused.
   *
   * @param files - The chosen files, none when the editor closed the dialog.
   */
  const handleChosenFiles = (files: File[]) => {
    const { acceptedFiles, rejections } = splitChosenFiles(
      files,
      accept,
      maxFileSize
    )

    if (acceptedFiles.length) {
      onAccepted(acceptedFiles)
    }

    rejections.forEach(showRejection)
  }

  /**
   * Does the same for the one file of a field that holds one.
   *
   * @param file - The chosen file, if any.
   */
  const handleChosenFile = (file: File | undefined) =>
    handleChosenFiles(file ? [file] : [])

  return { handleChosenFile, handleChosenFiles }
}
