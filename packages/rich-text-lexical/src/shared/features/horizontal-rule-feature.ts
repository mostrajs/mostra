import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Horizontal rules, Lexical's `horizontalrule` node, which separate the blocks of a document. It is
 * not among the default features.
 *
 * @returns The feature.
 */
export const HorizontalRuleFeature =
  (): RichTextFeatureOf<"horizontalRule"> => ({
    key: "horizontalRule",
    props: {},
  })

/** What the check of a document and the editor read for `horizontalRule`. */
export const HORIZONTAL_RULE_FEATURE_DEFINITION: RichTextFeatureDefinition<"horizontalRule"> =
  {
    key: "horizontalRule",
    nodeTypes: ["horizontalrule"],
    notAllowedMessage:
      "Remove the horizontal rules: this field does not allow them",
  }
