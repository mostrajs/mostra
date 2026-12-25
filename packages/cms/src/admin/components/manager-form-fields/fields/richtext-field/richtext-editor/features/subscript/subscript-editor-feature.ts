import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/** Subscript, which Lexical renders as `sub` and Markdown cannot write. */
export const SUBSCRIPT_EDITOR_FEATURE = buildTextFormatFeature({
  key: "subscript",
  labelKey: "richText.subscript",
  glyph: "X₂",
})
