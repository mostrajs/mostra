import { buildConfigError } from "../../config/build-config-error"
import { isPositiveWholeNumber } from "../../config/utils/is-positive-whole-number"

/**
 * Checks how deep a document's areas can nest: a positive whole number.
 *
 * @param depth - The depth, the default filled in.
 * @throws When it is not one.
 */
export const validateMaxDepth = (depth: number): void => {
  if (!isPositiveWholeNumber(depth)) {
    throw buildConfigError(`maxDepth: needs a positive whole number`)
  }
}
