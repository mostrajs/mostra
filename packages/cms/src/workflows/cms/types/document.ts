import type { DocumentStatus } from "../../../lib/collection"

/**
 * A document's row: its columns, and whatever else the read that returns it holds, such as its areas
 * from `get-cms-document`.
 */
export type DocumentRow = {
  id: string
  mostra_status: DocumentStatus
  updated_at: string | Date
  [column: string]: unknown
}
