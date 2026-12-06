/** A block as a document read returns it: its columns, `rank` and `area_id` included, and its type. */
export type DocumentBlock = {
  id: string
  /** The block type's slug. */
  block_type: string
  /** Set on a block whose type its area no longer allows, which only the Admin reads. */
  allowed?: false
  [column: string]: unknown
}

/** A document's areas, each under its name, with its blocks in order. */
export type DocumentAreas = Record<string, DocumentBlock[]>

/** An area model's row as the read returns it, with each block type's rows under its relation. */
export type DocumentAreaRow = {
  id: string
  name: string
  parent_id: string | null
  [relation: string]: unknown
}

/** A block's row as the read returns it. */
export type StoredBlockRow = {
  id: string
  rank: number
  [column: string]: unknown
}
