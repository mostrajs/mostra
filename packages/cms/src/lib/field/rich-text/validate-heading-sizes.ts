import type { RichTextHeading } from "../../../shared/rich-text/types/feature"
import { HEADINGS } from "../../../shared/rich-text/features/heading-feature"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks the heading feature's `enabledHeadingSizes`: a list of `h1` to `h6`.
 *
 * @param sizes - The levels the feature was given.
 * @param path - Where the feature sits, for error messages.
 * @returns The levels.
 * @throws When they are not such a list.
 */
export const validateHeadingSizes = (
  sizes: unknown,
  path: string
): RichTextHeading[] => {
  if (
    !Array.isArray(sizes) ||
    !sizes.every((size) => HEADINGS.includes(size))
  ) {
    throw buildConfigError(
      `${path}: "enabledHeadingSizes" must be a list of h1 to h6`
    )
  }

  return sizes
}
