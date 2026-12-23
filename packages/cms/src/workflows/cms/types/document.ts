import type { DocumentStatus } from "../../../lib/document"

/** A document as a list returns it: the row's columns, without relations or areas. */
export type DocumentRow = {
  id: string
  mostra_status: DocumentStatus
  updated_at: string | Date
  [column: string]: unknown
}
