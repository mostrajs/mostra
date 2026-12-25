import type { SubmittedBlock } from "../../../lib/document"
/**
 * A document ready for validation: the editor's values and areas, with the values the plugin added, and
 * the authorship the plugin stamps.
 */
export type PreparedDocument = {
  /** The document's own columns, without its areas. */
  field_values: Record<string, unknown>
  /** Each area the body holds, under its name; an area left out is kept as stored. */
  areas: Record<string, SubmittedBlock[]>
  /** Set for a new document only; an edit keeps the stored author. */
  mostra_created_by?: string
  mostra_updated_by: string
}
