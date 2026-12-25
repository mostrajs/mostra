import { INLINE_CODE } from "@lexical/markdown"
import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/** Inline code, which Lexical renders as `code` and `` ` `` makes. */
export const INLINE_CODE_EDITOR_FEATURE = buildTextFormatFeature(
  {
    key: "inlineCode",
    labelKey: "richText.inlineCode",
    glyph: "<>",
    glyphClassName: "font-mono",
  },
  { markdownTransformers: () => [INLINE_CODE] }
)
