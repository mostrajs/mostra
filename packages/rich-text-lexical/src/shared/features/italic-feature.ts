import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Italic text, Lexical's format bit 2.
 *
 * @returns The feature.
 */
export const ItalicFeature = (): RichTextFeatureOf<"italic"> => ({
  key: "italic",
  props: {},
})

/** What the check of a document and the editor read for `italic`. */
export const ITALIC_FEATURE_DEFINITION: RichTextFeatureDefinition<"italic"> = {
  key: "italic",
  nodeTypes: [],
  formatBit: FORMAT_BITS.italic,
  textFormat: "italic",
}
