import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Subscript text, never with superscript, Lexical's format bit 32.
 *
 * @returns The feature.
 */
export const SubscriptFeature = (): RichTextFeatureOf<"subscript"> => ({
  key: "subscript",
  props: {},
})

/** What the check of a document and the editor read for `subscript`. */
export const SUBSCRIPT_FEATURE_DEFINITION: RichTextFeatureDefinition<"subscript"> =
  {
    key: "subscript",
    nodeTypes: [],
    formatBit: FORMAT_BITS.subscript,
    textFormat: "subscript",
  }
