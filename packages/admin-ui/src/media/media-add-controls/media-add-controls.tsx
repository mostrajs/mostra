import { Photo } from "@medusajs/icons"
import { Button } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import { MediaDropzone } from "../media-dropzone"
import type { FileHandlers } from "../types/file-handlers"
import { formatFileSize } from "../utils/format-file-size"
import { formatAcceptedTypes } from "../utils/format-accepted-types"

type MediaAddControlsProps = FileHandlers & {
  /** The MIME types the field accepts, any type when empty. */
  accept: string[]
  /** The largest file the media source takes, in bytes. */
  maxFileSize: number
  /** The drop zone's label. */
  label: string
  /** Whether the source can be searched. Without it only the drop zone shows. */
  searchable: boolean
  disabled?: boolean
  /** Opens the library. */
  onOpenLibrary: () => void
}

/**
 * How a media field takes a file: a drop zone with the accepted types and the limit, and **Choose from
 * library** when the source can be searched.
 *
 * @param props - The accepted types and limit, the label, the source's search, whether it is
 * disabled, and the handlers of the files and the library.
 */
export const MediaAddControls = ({
  accept,
  maxFileSize,
  label,
  searchable,
  disabled,
  onFile,
  onFiles,
  onOpenLibrary,
}: MediaAddControlsProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const max = formatFileSize(maxFileSize)
  const hint = accept.length
    ? t("media.picker.dropzoneHint", {
        formats: formatAcceptedTypes(accept, t),
        max,
      })
    : t("media.picker.dropzoneHintAnyType", { max })

  return (
    <>
      <MediaDropzone
        accept={accept}
        label={label}
        hint={hint}
        disabled={disabled}
        onFile={onFile}
        onFiles={onFiles}
      />
      {searchable && (
        <div>
          <Button
            size="small"
            variant="secondary"
            type="button"
            disabled={disabled}
            onClick={onOpenLibrary}
          >
            <Photo />
            {t("media.picker.chooseFromLibrary")}
          </Button>
        </div>
      )}
    </>
  )
}
