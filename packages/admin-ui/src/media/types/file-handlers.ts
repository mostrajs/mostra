/** What a control calls with the files an editor chose. */
export type FileHandlers = {
  /** Called with the first file dropped or browsed. The caller checks it. */
  onFile?: (file: File | undefined) => void
  /**
   * Called with all the files dropped or browsed, in place of `onFile`. The browser's dialog then lets the
   * editor choose several.
   */
  onFiles?: (files: File[]) => void
}
