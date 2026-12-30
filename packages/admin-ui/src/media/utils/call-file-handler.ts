import type { FileHandlers } from "../types/file-handlers"

/**
 * Gives the chosen files to the handler a control has: all of them to `onFiles`, or the first one to `onFile`.
 *
 * @param files - The files dropped or browsed.
 * @param handlers - The control's handlers.
 */
export const callFileHandler = (
  files: File[],
  { onFile, onFiles }: FileHandlers
): void => {
  if (onFiles) {
    onFiles(files)
    return
  }

  onFile?.(files[0])
}
