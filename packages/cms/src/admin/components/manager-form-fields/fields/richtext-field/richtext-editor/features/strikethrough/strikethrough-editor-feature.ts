import { STRIKETHROUGH } from "@lexical/markdown"
import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/** Struck-through text, which `~~` makes. */
export const STRIKETHROUGH_EDITOR_FEATURE = buildTextFormatFeature(
  {
    key: "strikethrough",
    labelKey: "richText.strikethrough",
    glyph: "S",
    glyphClassName: "line-through",
  },
  {
    theme: { text: { strikethrough: "line-through" } },
    markdownTransformers: () => [STRIKETHROUGH],
  }
)
