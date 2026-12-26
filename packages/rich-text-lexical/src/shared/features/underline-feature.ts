import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Underlined text, Lexical's format bit 8.
 *
 * @returns The feature.
 */
export const UnderlineFeature = (): RichTextFeatureOf<"underline"> => ({
  key: "underline",
  props: {},
})

/** What the check of a document and the editor read for `underline`. */
export const UNDERLINE_FEATURE_DEFINITION: RichTextFeatureDefinition<"underline"> =
  {
    key: "underline",
    nodeTypes: [],
    formatBit: FORMAT_BITS.underline,
    textFormat: "underline",
  }
