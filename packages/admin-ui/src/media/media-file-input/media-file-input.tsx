import { forwardRef } from "react"
import type { FileHandlers } from "../types/file-handlers"
import { callFileHandler } from "../utils/call-file-handler"

type MediaFileInputProps = FileHandlers & {
  /** The MIME types the browser's file dialog offers. */
  accept: string[]
}

/**
 * A hidden file input that a button opens through its ref. It takes several files with `onFiles`. It is cleared
 * after each choice, so the same file can be chosen again.
 *
 * @param props - The accepted types and the handler of the chosen files.
 */
export const MediaFileInput = forwardRef<HTMLInputElement, MediaFileInputProps>(
  ({ accept, onFile, onFiles }, ref) => (
    <input
      hidden
      ref={ref}
      type="file"
      multiple={Boolean(onFiles)}
      accept={accept.join(",")}
      onChange={(event) => {
        callFileHandler(Array.from(event.target.files ?? []), {
          onFile,
          onFiles,
        })
        event.target.value = ""
      }}
    />
  )
)

MediaFileInput.displayName = "MediaFileInput"
