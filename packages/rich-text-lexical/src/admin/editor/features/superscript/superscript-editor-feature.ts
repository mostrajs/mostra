import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/** Superscript, which Lexical renders as `sup` and Markdown cannot write. */
export const SUPERSCRIPT_EDITOR_FEATURE = buildTextFormatFeature({
  key: "superscript",
  labelKey: "richText.superscript",
  glyph: "X²",
})
