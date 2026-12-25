import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Quotes, Lexical's `quote` node.
 *
 * @returns The feature.
 */
export const BlockquoteFeature = (): RichTextFeatureOf<"blockquote"> => ({
  key: "blockquote",
  props: {},
})

/** What the check of a document and the editor read for `blockquote`. */
export const BLOCKQUOTE_FEATURE_DEFINITION: RichTextFeatureDefinition<"blockquote"> =
  {
    key: "blockquote",
    nodeTypes: ["quote"],
    notAllowedMessage: "Remove the quotes: this field does not allow them",
  }
