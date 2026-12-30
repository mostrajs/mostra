import { ArrowDownMini, ArrowUpMini, Trash } from "@medusajs/icons"
import { Text, toast } from "@medusajs/ui"
import { useState } from "react"
import { useManagerFormFieldsTranslation } from "../../i18n/hooks/use-manager-form-fields-translation"
import { MediaAddControls } from "../media-add-controls"
import { MediaLibraryModal } from "../media-library-modal"
import { MediaRow } from "../media-row"
import { useMediaFileCheck } from "../hooks/use-media-file-check"
import type { MediaRecord } from "../types/media-record"

export type MediaListFieldProps = {
  value: MediaRecord[]
  /** The field's only output: the files in their new order. */
  onChange: (value: MediaRecord[]) => void
  /** The MIME types the field accepts, for both upload and library. Any type when empty. */
  accept: string[]
  /** The largest file the media source takes, in bytes. */
  maxFileSize: number
  /** Keeps a chosen file until the form's save uploads it, and answers the record that previews it. */
  addPendingFile: (file: File) => MediaRecord
  /** The most files the field holds. No limit when left out. */
  max?: number
  /** Whether the source can be searched. Without it the field offers upload only. */
  searchable: boolean
  /** Opens the library stacked on the route modal around the field. Leave it out anywhere else. */
  stackedModalId?: string
  disabled?: boolean
}

/**
 * A form field that holds several files from the media source, in order. Each row moves up or down or is
 * removed. Until the field holds `max`, a drop zone adds one file or several, and the library adds one when the
 * source can be searched.
 *
 * Its one output is `onChange`. It writes nothing. A chosen file is kept, previewed from the browser, until
 * the form's save uploads it. Removing a row deletes no file.
 *
 * @param props - The files and their handler, the accepted types, the source's limit and search, the
 * holder of chosen files, the field's `max`, the stacking id and whether it is disabled.
 */
export const MediaListField = ({
  value,
  onChange,
  accept,
  maxFileSize,
  addPendingFile,
  max,
  searchable,
  stackedModalId,
  disabled,
}: MediaListFieldProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const [libraryOpen, setLibraryOpen] = useState(false)
  const isFull = max !== undefined && value.length >= max

  /**
   * Adds a file at the end of the list.
   *
   * @param media - The record picked in the library.
   */
  const handleAdd = (media: MediaRecord) => onChange([...value, media])

  /**
   * Adds the chosen files at the end of the list, as many as the field still takes, and says so when some are
   * left out.
   *
   * @param files - The files that passed the checks.
   */
  const handleAddFiles = (files: File[]) => {
    const addedFiles =
      max === undefined ? files : files.slice(0, max - value.length)

    onChange([...value, ...addedFiles.map(addPendingFile)])

    if (addedFiles.length < files.length) {
      toast.error(t("media.picker.overLimit", { count: max }))
    }
  }

  /**
   * Moves a file to another place in the list.
   *
   * @param from - Its place now.
   * @param to - Its new place.
   */
  const handleMove = (from: number, to: number) => {
    const reorderedMedia = [...value]
    const [moved] = reorderedMedia.splice(from, 1)
    reorderedMedia.splice(to, 0, moved)
    onChange(reorderedMedia)
  }

  const { handleChosenFiles } = useMediaFileCheck(
    accept,
    maxFileSize,
    handleAddFiles
  )

  return (
    <div className="flex flex-col gap-y-2">
      {value.map((media, index) => (
        <MediaRow
          key={`${media.id}-${index}`}
          media={media}
          groups={[
            {
              actions: [
                {
                  label: t("media.picker.moveUp"),
                  icon: <ArrowUpMini />,
                  disabled: disabled || index === 0,
                  onClick: () => handleMove(index, index - 1),
                },
                {
                  label: t("media.picker.moveDown"),
                  icon: <ArrowDownMini />,
                  disabled: disabled || index === value.length - 1,
                  onClick: () => handleMove(index, index + 1),
                },
              ],
            },
            {
              actions: [
                {
                  label: t("media.picker.remove"),
                  icon: <Trash />,
                  disabled,
                  onClick: () =>
                    onChange(value.filter((_, position) => position !== index)),
                },
              ],
            },
          ]}
        />
      ))}
      {isFull ? (
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          {t("media.picker.full", { count: max })}
        </Text>
      ) : (
        <MediaAddControls
          accept={accept}
          maxFileSize={maxFileSize}
          label={t("media.picker.addFile")}
          searchable={searchable}
          disabled={disabled}
          onFiles={handleChosenFiles}
          onOpenLibrary={() => setLibraryOpen(true)}
        />
      )}
      {searchable && (
        <MediaLibraryModal
          open={libraryOpen}
          onOpenChange={setLibraryOpen}
          stackedModalId={stackedModalId}
          accept={accept}
          onSelect={handleAdd}
        />
      )}
    </div>
  )
}
