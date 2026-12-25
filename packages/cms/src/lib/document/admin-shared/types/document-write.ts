/**
 * A block as a body sends it: the values of its fields, and its id when it is stored. A stale block is
 * sent as `{ id, mostra_block_type }` only.
 */
export type SubmittedBlock = {
  id?: string
  /** The block type's slug. */
  mostra_block_type: string
  [column: string]: unknown
}

/** Ids per model, each model named after its service key. */
export type RowIds = { serviceKey: string; ids: string[] }[]

/** The create or the update calls of a write: the rows of each model, the model named after its service key. */
export type RowCalls = { serviceKey: string; rows: Record<string, unknown>[] }[]

/** The calls a save makes, grouped by model and named after its service key. */
export type DocumentWrite = {
  /** Parents first: the document, then the area rows, then the blocks. */
  create: RowCalls
  update: RowCalls
  /** Soft deletes. */
  delete: RowIds
}

/** What a save submits: the document's own values, its authorship and the areas the body has. */
export type DocumentSubmission = {
  ownValues: Record<string, unknown>
  /** Set for a new document only, as an edit keeps the stored author. */
  mostra_created_by?: string
  /** Left out by a write that keeps the stored editor, as a publish does. */
  mostra_updated_by?: string
  /** Each area the body has, under its name. An area left out is kept as stored. */
  areas?: Record<string, SubmittedBlock[]>
}
