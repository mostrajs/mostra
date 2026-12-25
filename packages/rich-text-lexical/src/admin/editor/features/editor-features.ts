import type { RichTextFeatureKey } from "../../../../../../../shared/rich-text/types/feature"
import { BLOCKQUOTE_EDITOR_FEATURE } from "./blockquote/blockquote-editor-feature"
import { BOLD_EDITOR_FEATURE } from "./bold/bold-editor-feature"
import { DRAG_HANDLE_EDITOR_FEATURE } from "./drag-handle/drag-handle-editor-feature"
import { FULL_SCREEN_EDITOR_FEATURE } from "./full-screen/full-screen-editor-feature"
import { HEADING_EDITOR_FEATURE } from "./heading/heading-editor-feature"
import { HORIZONTAL_RULE_EDITOR_FEATURE } from "./horizontal-rule/horizontal-rule-editor-feature"
import { INLINE_CODE_EDITOR_FEATURE } from "./inline-code/inline-code-editor-feature"
import { ITALIC_EDITOR_FEATURE } from "./italic/italic-editor-feature"
import { LINK_EDITOR_FEATURE } from "./link/link-editor-feature"
import { MARKDOWN_SHORTCUTS_EDITOR_FEATURE } from "./markdown-shortcuts/markdown-shortcuts-editor-feature"
import { MARKDOWN_VIEW_EDITOR_FEATURE } from "./markdown-view/markdown-view-editor-feature"
import { ORDERED_LIST_EDITOR_FEATURE } from "./list/ordered-list-editor-feature"
import { STRIKETHROUGH_EDITOR_FEATURE } from "./strikethrough/strikethrough-editor-feature"
import { SUBSCRIPT_EDITOR_FEATURE } from "./subscript/subscript-editor-feature"
import { SUPERSCRIPT_EDITOR_FEATURE } from "./superscript/superscript-editor-feature"
import { UNDERLINE_EDITOR_FEATURE } from "./underline/underline-editor-feature"
import { UNORDERED_LIST_EDITOR_FEATURE } from "./list/unordered-list-editor-feature"
import type { EditorFeature } from "./types/editor-feature"

/**
 * Every built-in feature's part of the editor, by its key, as `FEATURE_DEFINITIONS` holds what the
 * server reads for it. Its order, not the field's, is the order of the toolbar's items, the block type
 * menu's options and the Markdown. A new feature joins as one more entry.
 */
export const EDITOR_FEATURES: {
  [TKey in RichTextFeatureKey]: EditorFeature<TKey>
} = {
  bold: BOLD_EDITOR_FEATURE,
  italic: ITALIC_EDITOR_FEATURE,
  underline: UNDERLINE_EDITOR_FEATURE,
  strikethrough: STRIKETHROUGH_EDITOR_FEATURE,
  inlineCode: INLINE_CODE_EDITOR_FEATURE,
  subscript: SUBSCRIPT_EDITOR_FEATURE,
  superscript: SUPERSCRIPT_EDITOR_FEATURE,
  heading: HEADING_EDITOR_FEATURE,
  unorderedList: UNORDERED_LIST_EDITOR_FEATURE,
  orderedList: ORDERED_LIST_EDITOR_FEATURE,
  blockquote: BLOCKQUOTE_EDITOR_FEATURE,
  horizontalRule: HORIZONTAL_RULE_EDITOR_FEATURE,
  link: LINK_EDITOR_FEATURE,
  markdownShortcuts: MARKDOWN_SHORTCUTS_EDITOR_FEATURE,
  fullScreen: FULL_SCREEN_EDITOR_FEATURE,
  dragHandle: DRAG_HANDLE_EDITOR_FEATURE,
  markdownView: MARKDOWN_VIEW_EDITOR_FEATURE,
}
