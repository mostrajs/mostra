import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/**
 * Underlined text, which Markdown cannot write. Lexical gives text that is underlined and struck
 * through one class alone, and `underline` and `line-through` each set `text-decoration-line`, so two
 * of the dashboard's classes would draw one line: that class is the plugin's own.
 */
export const UNDERLINE_EDITOR_FEATURE = buildTextFormatFeature(
  {
    key: "underline",
    labelKey: "richText.underline",
    glyph: "U",
    glyphClassName: "underline",
  },
  {
    theme: {
      text: {
        underline: "underline",
        underlineStrikethrough: "cms-rich-text-underline-strikethrough",
      },
    },
    styles: [
      ".cms-rich-text-underline-strikethrough { text-decoration-line: underline line-through; }",
    ],
  }
)
