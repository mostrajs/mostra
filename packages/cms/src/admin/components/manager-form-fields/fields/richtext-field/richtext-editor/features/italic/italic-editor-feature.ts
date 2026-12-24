import { ITALIC_STAR, ITALIC_UNDERSCORE } from "@lexical/markdown"
import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/**
 * Italic text. Lexical renders text that is bold and italic as `strong` alone and marks the italic
 * only by the theme's class, and the dashboard holds no `italic`, so the class is the plugin's own.
 * Its letter is drawn with an inline style for the same reason. `*` and `_` make it.
 */
export const ITALIC_EDITOR_FEATURE = buildTextFormatFeature(
  {
    key: "italic",
    labelKey: "richText.italic",
    glyph: "I",
    glyphStyle: { fontFamily: "serif", fontStyle: "italic" },
  },
  {
    theme: { text: { italic: "cms-rich-text-italic" } },
    styles: [".cms-rich-text-italic { font-style: italic; }"],
    markdownTransformers: () => [ITALIC_STAR, ITALIC_UNDERSCORE],
  }
)
