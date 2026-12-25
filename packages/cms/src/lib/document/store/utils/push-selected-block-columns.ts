import type { StoreAreaSelection } from "../../types/store-selection"
import { BLOCK_PLACE_COLUMNS } from "../../constants/tree-columns"

/**
 * Gathers, per block type, the fields selected of it in any area.
 *
 * @param selection - An area's selection.
 * @param selectedBlockColumns - The fields gathered so far, by block type, which this fills.
 */
export const pushSelectedBlockColumns = (
  selection: StoreAreaSelection,
  selectedBlockColumns: Map<string, Set<string>>
): void => {
  for (const [slug, block] of Object.entries(selection)) {
    const gathered =
      selectedBlockColumns.get(slug) ?? new Set(BLOCK_PLACE_COLUMNS)

    block.fields.forEach((field) => gathered.add(field))
    selectedBlockColumns.set(slug, gathered)
    Object.values(block.areas).forEach((areaSelection) =>
      pushSelectedBlockColumns(areaSelection, selectedBlockColumns)
    )
  }
}
