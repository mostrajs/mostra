/**
 * Rethrows an error of the editor, so the error boundary of the CMS's input shows a message instead of
 * an editor in an unknown state. The editor's `onError`.
 *
 * @param error - The editor's error.
 * @throws The error, always.
 */
export const throwEditorError = (error: Error): never => {
  throw error
}
