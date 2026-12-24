import type { AreaConfig } from "../../../config/admin-shared"

/**
 * Tells whether an area allows a block type.
 *
 * @param area - The area.
 * @param type - The block type's slug.
 * @returns Whether the area lists the type among its blocks.
 */
export const isAllowedInArea = (
  area: Pick<AreaConfig, "blocks">,
  type: string
): boolean => area.blocks.includes(type)
