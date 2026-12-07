/** A block as a document read returns it: its columns, `mostra_rank` and `mostra_area_id` included, and its type. */
export type DocumentBlock = {
  id: string
  /** The block type's slug. */
  mostra_block_type: string
  /** Set on a block whose type its area no longer allows, which only the Admin reads. */
  mostra_allowed?: false
  [column: string]: unknown
}

/** A document's areas, each under its name, with its blocks in order. */
export type DocumentAreas = Record<string, DocumentBlock[]>

/** An area model's row as the read returns it, with each block type's rows under its relation. */
export type DocumentAreaRow = {
  id: string
  mostra_name: string
  mostra_parent_id: string | null
  [relation: string]: unknown
}

/** A block's row as the read returns it. */
export type StoredBlockRow = {
  id: string
  mostra_rank: number
  [column: string]: unknown
}
