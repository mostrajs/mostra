import { HEADINGS } from "../../../../shared/features/heading-feature"
import type { ResolvedRichTextFeatureProps } from "../../../../shared/types/feature"
import { DEFAULT_LINK_POLICY } from "@mostrajs/cms/shared"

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
