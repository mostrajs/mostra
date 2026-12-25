import type { RichTextHeadingLevel } from "../../../shared/rich-text/types/feature"
import { HEADINGS } from "../../../shared/rich-text/features/heading-feature"
import { validateHeadingSizes } from "./validate-heading-sizes"

/**
 * Resolves the heading feature's `enabledHeadingSizes`: in order, each once, all six when left out.
 *
 * @param sizes - The levels the feature was given.
 * @param place - Where the feature sits, for error messages.
 * @returns The levels.
 * @throws When the levels are not a list of `h1` to `h6`.
 */
export const prepareHeadingSizes = (
  sizes: unknown,
  place: string
): RichTextHeadingLevel[] => {
  if (sizes === undefined) {
    return [...HEADINGS]
  }

  const givenSizes = validateHeadingSizes(sizes, place)

  return HEADINGS.filter((size) => givenSizes.includes(size))
}
