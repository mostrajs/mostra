/** The columns a block needs to sit in its tree, whatever the store answers of it. */
export const BLOCK_PLACE_COLUMNS = ["id", "mostra_rank", "mostra_area_id"]

/** The columns of an area row the tree is built from. */
export const AREA_ROW_FIELDS = [
  "mostra_areas.id",
  "mostra_areas.mostra_name",
  "mostra_areas.mostra_parent_id",
]
