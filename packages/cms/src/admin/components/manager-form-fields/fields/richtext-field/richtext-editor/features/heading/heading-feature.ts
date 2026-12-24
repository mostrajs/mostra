import { type ElementTransformer, HEADING } from "@lexical/markdown"
import type { RichTextHeadingLevel } from "../../../../../../../../shared/rich-text/types/feature"
import type { EditorFeature } from "../types/editor-feature"

/**
 * Builds the heading shortcut of a field: `#` to `######` make a heading of their level only when the
 * field offers that level, as Lexical's `HEADING` makes `h1` to `h6`.
 *
 * @param levels - The heading levels the field offers.
 * @returns The transformer.
 */
const buildHeadingTransformer = (
  levels: readonly RichTextHeadingLevel[]
): ElementTransformer => ({
  ...HEADING,
  // `false` leaves the typed text as it is.
  replace: (parentNode, children, match, isImport) =>
    levels.includes(`h${match[1].length}` as RichTextHeadingLevel) &&
    HEADING.replace(parentNode, children, match, isImport),
})

/**
 * Headings, which `RichTextExtension` registers: their classes, from Medusa's design system, the
 * levels the field offers in the block type menu, and their shortcuts.
 */
export const HEADING_EDITOR_FEATURE: EditorFeature<"heading"> = {
  key: "heading",
  theme: {
    heading: {
      h1: "h1-core mb-2",
      h2: "h2-core mb-2",
      h3: "h3-core mb-2",
      h4: "txt-compact-large-plus mb-2",
      h5: "txt-compact-medium-plus mb-2",
      h6: "txt-compact-small-plus mb-2",
    },
  },
  blockTypes: ({ enabledHeadingSizes }) => enabledHeadingSizes,
  markdownTransformers: ({ props }) => [
    buildHeadingTransformer(props.enabledHeadingSizes),
  ],
}
