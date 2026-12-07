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
export type RowIds = { key: string; ids: string[] }[]

/** The calls a save makes, grouped by model and named after its service key. */
export type DocumentWrite = {
  /** Parents first: the document, then the area rows, then the blocks. */
  create: { key: string; rows: Record<string, unknown>[] }[]
  update: { key: string; rows: Record<string, unknown>[] }[]
  /** Soft deletes. */
  delete: RowIds
}
