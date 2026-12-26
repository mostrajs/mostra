import type { RichTextFeatureKey } from "../types/feature"
import { BLOCKQUOTE_FEATURE_DEFINITION } from "./blockquote-feature"
import { BOLD_FEATURE_DEFINITION } from "./bold-feature"
import { DRAG_HANDLE_FEATURE_DEFINITION } from "./drag-handle-feature"
import { FULL_SCREEN_FEATURE_DEFINITION } from "./full-screen-feature"
import { HEADING_FEATURE_DEFINITION } from "./heading-feature"
import { HORIZONTAL_RULE_FEATURE_DEFINITION } from "./horizontal-rule-feature"
import { INLINE_CODE_FEATURE_DEFINITION } from "./inline-code-feature"
import { ITALIC_FEATURE_DEFINITION } from "./italic-feature"
import { LINK_FEATURE_DEFINITION } from "./link-feature"
import { MARKDOWN_SHORTCUTS_FEATURE_DEFINITION } from "./markdown-shortcuts-feature"
import { MARKDOWN_VIEW_FEATURE_DEFINITION } from "./markdown-view-feature"
import { ORDERED_LIST_FEATURE_DEFINITION } from "./ordered-list-feature"
import { STRIKETHROUGH_FEATURE_DEFINITION } from "./strikethrough-feature"
import { SUBSCRIPT_FEATURE_DEFINITION } from "./subscript-feature"
import { SUPERSCRIPT_FEATURE_DEFINITION } from "./superscript-feature"
import { UNDERLINE_FEATURE_DEFINITION } from "./underline-feature"
import { UNORDERED_LIST_FEATURE_DEFINITION } from "./unordered-list-feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Every built-in feature's definition, by its key: what the check of a document and the editor read
 * for it. A new feature joins as one more entry.
 */
export const FEATURE_DEFINITIONS: {
  [TKey in RichTextFeatureKey]: RichTextFeatureDefinition<TKey>
} = {
  bold: BOLD_FEATURE_DEFINITION,
  italic: ITALIC_FEATURE_DEFINITION,
  underline: UNDERLINE_FEATURE_DEFINITION,
  strikethrough: STRIKETHROUGH_FEATURE_DEFINITION,
  inlineCode: INLINE_CODE_FEATURE_DEFINITION,
  subscript: SUBSCRIPT_FEATURE_DEFINITION,
  superscript: SUPERSCRIPT_FEATURE_DEFINITION,
  heading: HEADING_FEATURE_DEFINITION,
  unorderedList: UNORDERED_LIST_FEATURE_DEFINITION,
  orderedList: ORDERED_LIST_FEATURE_DEFINITION,
  blockquote: BLOCKQUOTE_FEATURE_DEFINITION,
  horizontalRule: HORIZONTAL_RULE_FEATURE_DEFINITION,
  link: LINK_FEATURE_DEFINITION,
  markdownShortcuts: MARKDOWN_SHORTCUTS_FEATURE_DEFINITION,
  fullScreen: FULL_SCREEN_FEATURE_DEFINITION,
  dragHandle: DRAG_HANDLE_FEATURE_DEFINITION,
  markdownView: MARKDOWN_VIEW_FEATURE_DEFINITION,
}
