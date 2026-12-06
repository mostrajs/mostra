import { HEADINGS } from "../../../../../../../../shared/rich-text/features/heading-feature"
import type { ResolvedRichTextFeatureProps } from "../../../../../../../../shared/rich-text/types/feature"
import { DEFAULT_LINK_POLICY } from "../../../../../../../../shared/sanitize/constants/link-policy"

/**
 * Per feature, the options that allow the most: every heading level and the default link policy. The
 * Markdown view writes a document with every feature at these, so whatever the document holds is
 * written, whatever the field allows.
 */
export const WIDEST_FEATURE_PROPS: ResolvedRichTextFeatureProps = {
  bold: {},
  italic: {},
  underline: {},
  strikethrough: {},
  inlineCode: {},
  subscript: {},
  superscript: {},
  heading: { enabledHeadingSizes: HEADINGS },
  unorderedList: {},
  orderedList: {},
  blockquote: {},
  horizontalRule: {},
  link: { linkPolicy: DEFAULT_LINK_POLICY },
  markdownShortcuts: {},
  fullScreen: {},
  dragHandle: {},
  markdownView: {},
}
