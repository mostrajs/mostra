import {
  BOLD_ITALIC_STAR,
  BOLD_ITALIC_UNDERSCORE,
  BOLD_STAR,
  BOLD_UNDERSCORE,
} from "@lexical/markdown"
import { findFeature } from "../../../../../../../../shared/rich-text/utils/find-feature"
import { buildTextFormatFeature } from "../text-format/build-text-format-feature"

/**
 * Bold text. Its letter is drawn with an inline style, as neither the dashboard nor `@medusajs/ui`
 * holds `font-semibold`. Lexical renders it as `strong`, which the dashboard's base styles draw.
 * `**` and `__` make it, and `***` and `___` make it with italic in a field that has italic too.
 */
export const BOLD_EDITOR_FEATURE = buildTextFormatFeature(
  {
    key: "bold",
    labelKey: "richText.bold",
    glyph: "B",
    glyphStyle: { fontWeight: 600 },
  },
  {
    markdownTransformers: ({ settings }) => [
      ...(findFeature(settings.features, "italic")
        ? [BOLD_ITALIC_STAR, BOLD_ITALIC_UNDERSCORE]
        : []),
      BOLD_STAR,
      BOLD_UNDERSCORE,
    ],
  }
)
