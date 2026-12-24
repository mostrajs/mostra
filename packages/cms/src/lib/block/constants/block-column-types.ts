/** The column the plugin writes on every block: its position in its area. */
export const BLOCK_COLUMN_TYPES: Record<string, string> = {
  mostra_rank: "number",
}

/** The columns the plugin writes on every block, kept out of the fields. */
export const BLOCK_COLUMN_NAMES = Object.keys(BLOCK_COLUMN_TYPES)
