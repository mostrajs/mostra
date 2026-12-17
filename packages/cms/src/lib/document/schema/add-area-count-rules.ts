import type { z as zod } from "@medusajs/framework/zod"
import type { RegistryArea } from "../../area/types/area"
import { formatAreaCountMessage } from "./utils/format-area-count-message"

/**
 * Adds to the schema of an area's blocks the area's `minRows` and `maxRows`.
 *
 * @param list - The schema of the list of blocks.
 * @param area - The area.
 * @returns The schema with the limits the area has.
 */
export const addAreaCountRules = (
  list: zod.ZodArray,
  { minRows, maxRows }: Pick<RegistryArea<unknown>, "minRows" | "maxRows">
): zod.ZodArray => {
  const withMin = minRows
    ? list.min(minRows, formatAreaCountMessage("minRows", minRows))
    : list

  return maxRows
    ? withMin.max(maxRows, formatAreaCountMessage("maxRows", maxRows))
    : withMin
}
