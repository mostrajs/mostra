import { FORMAT_BITS } from "../constants/format-bits"
import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Code within a line of text, Lexical's format bit 16.
 *
 * @returns The feature.
 */
export const InlineCodeFeature = (): RichTextFeatureOf<"inlineCode"> => ({
  key: "inlineCode",
  props: {},
})

/** What the check of a document and the editor read for `inlineCode`. */
export const INLINE_CODE_FEATURE_DEFINITION: RichTextFeatureDefinition<"inlineCode"> =
  {
    key: "inlineCode",
    nodeTypes: [],
    formatBit: FORMAT_BITS.code,
    textFormat: "code",
  }
