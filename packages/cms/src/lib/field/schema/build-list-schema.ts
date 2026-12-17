import type { z as zod } from "@medusajs/framework/zod"

/**
 * Builds the schema of a field holding several values: a list of its items, no longer than its `max`.
 *
 * @param z - The Zod instance of the caller.
 * @param item - The schema of one value.
 * @param max - The most values, or `undefined` for no limit.
 * @param tooMany - The message of a list longer than `max`.
 * @returns The list's schema.
 */
export const buildListSchema = (
  z: typeof zod,
  item: zod.ZodType,
  max: number | undefined,
  tooMany: string
): zod.ZodType => {
  const list = z.array(item)

  // A refinement, not `.max()`: Zod 4 runs `.max()` on a text too, so a text would also be "too big".
  return max === undefined
    ? list
    : list.refine((values) => values.length <= max, { message: tooMany })
}
