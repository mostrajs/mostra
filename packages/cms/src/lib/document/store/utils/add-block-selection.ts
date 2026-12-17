import type {
  StoreAreaSelection,
  StoreBlockSelection,
} from "../../types/store-selection"

/**
 * Gets the selection of a block type in an area, adding an empty one.
 *
 * @param selection - The area's selection.
 * @param slug - The block type's slug.
 * @returns The block type's selection.
 */
export const addBlockSelection = (
  selection: StoreAreaSelection,
  slug: string
): StoreBlockSelection => {
  selection[slug] ??= { fields: [], areas: {} }
  return selection[slug]
}
