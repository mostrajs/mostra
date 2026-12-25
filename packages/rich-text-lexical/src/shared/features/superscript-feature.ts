import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Superscript text, never with subscript, Lexical's format bit 64.
 *
 * @returns The feature.
 */
export const SuperscriptFeature = (): RichTextFeatureOf<"superscript"> => ({
  key: "superscript",
  props: {},
})

/** What the check of a document and the editor read for `superscript`. */
export const SUPERSCRIPT_FEATURE_DEFINITION: RichTextFeatureDefinition<"superscript"> =
  {
    key: "superscript",
    nodeTypes: [],
    formatBit: FORMAT_BITS.superscript,
    textFormat: "superscript",
  }
