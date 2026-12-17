import { DEFAULT_MAX_DEPTH } from "../constants/max-depth"
import { validateMaxDepth } from "./validate-max-depth"

/**
 * Resolves how deep a document's areas can nest.
 *
 * @param maxDepth - The config's `maxDepth`.
 * @returns The depth, 4 when left out.
 * @throws When it is not a positive whole number.
 */
export const prepareMaxDepth = (maxDepth: number | undefined): number => {
  const depth = maxDepth ?? DEFAULT_MAX_DEPTH

  validateMaxDepth(depth)

  return depth
}
