import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Struck-through text, Lexical's format bit 4.
 *
 * @returns The feature.
 */
export const StrikethroughFeature = (): RichTextFeatureOf<"strikethrough"> => ({
  key: "strikethrough",
  props: {},
})

/** What the check of a document and the editor read for `strikethrough`. */
export const STRIKETHROUGH_FEATURE_DEFINITION: RichTextFeatureDefinition<"strikethrough"> =
  {
    key: "strikethrough",
    nodeTypes: [],
    formatBit: FORMAT_BITS.strikethrough,
    textFormat: "strikethrough",
  }
