import type { StoreSelection } from "../../types/store-selection"

/**
 * Tells whether the store's selection names an area, so the area rows have to be read.
 *
 * @param selection - What the store answers.
 * @returns Whether it names one.
 */
export const hasSelectedAreas = ({
  areas,
}: Pick<StoreSelection, "areas">): boolean => Object.keys(areas).length > 0
