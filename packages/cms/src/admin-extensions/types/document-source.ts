import type { DocumentValue } from "./document-value"
/** What the plugin's Admin provides of a document form, for `useDocumentValue`. */
export type DocumentSource = {
  /** Calls `onChange` on every change of the form's values; returns what stops it. */
  subscribe: (onChange: () => void) => () => void
  /** The document now, the form's values over the stored ones, as a component reads it. */
  getDocument: () => DocumentValue
}
