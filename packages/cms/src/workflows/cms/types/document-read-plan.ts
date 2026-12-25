import type { StoreSelection } from "../../../lib/document"

/** What a read of documents takes: its fields, whether it builds areas, and the store's selection. */
export type DocumentReadPlan = {
  /** The fields `query.graph` reads. */
  fields: string[]
  /** Whether the read holds areas, which the step then builds under their names. */
  withAreas: boolean
  /** The store's selection; none for a read of the default fields. */
  selection?: StoreSelection
  /** The Query context that reads only the published documents of a selected relation. */
  context?: Record<string, unknown>
}
