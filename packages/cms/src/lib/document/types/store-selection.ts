/** What the store answers of one block type in one area: its fields and its areas. */
export type StoreBlockSelection = {
  fields: string[]
  areas: Record<string, StoreAreaSelection>
}

/** What the store answers of one area: each block type it keeps, by slug. */
export type StoreAreaSelection = Record<string, StoreBlockSelection>

/** What the store answers of a document, as the fields Medusa resolved name it. */
export type StoreSelection = {
  /** The document's own columns, `id` always among them. */
  columns: string[]
  /** Each area named, by name. */
  areas: Record<string, StoreAreaSelection>
  /**
   * Each relation to a registered collection named, by name: the columns of its target answered, `id`,
   * `mostra_status`, `mostra_published_at` and `updated_at` always among them.
   */
  relations: Record<string, string[]>
  /** Every other path, read as it is: one a project opened with `allowFields`, such as its own link. */
  paths: string[]
}
