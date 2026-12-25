import type { z as zod } from "@medusajs/framework/zod"
import type { RegistryArea } from "../../../area/admin-shared"
import { formatAreaCountMessage } from "./utils/format-area-count-message"

/**
 * Adds to the schema of an area's blocks the area's `minRows` and `maxRows`.
 *
 * @param areaSchema - The schema of the list of blocks.
 * @param area - The area.
 * @returns The schema with the limits the area has.
 */
export const addAreaCountRules = (
  areaSchema: zod.ZodArray,
  { minRows, maxRows }: Pick<RegistryArea<unknown>, "minRows" | "maxRows">
): zod.ZodArray => {
  // Refinements, not `.min()` and `.max()`: Zod 4 runs those on a text too, so a text would also miss the limit.
  const withMin = minRows
    ? areaSchema.refine((blocks) => blocks.length >= minRows, {
        message: formatAreaCountMessage("minRows", minRows),
      })
    : areaSchema

  return maxRows
    ? withMin.refine((blocks) => blocks.length <= maxRows, {
        message: formatAreaCountMessage("maxRows", maxRows),
      })
    : withMin
}
