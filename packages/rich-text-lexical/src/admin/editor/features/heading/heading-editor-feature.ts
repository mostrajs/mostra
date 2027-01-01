import { type ElementTransformer, HEADING } from "@lexical/markdown"
import type { RichTextHeadingLevel } from "../../../../shared/types/feature"
import type { EditorFeature } from "../types/editor-feature"

/**
 * Lists the heading shortcut of a field, Lexical's `HEADING` for the levels the field offers. Its
 * expression matches those levels alone, as an import cuts off what it matches before `replace` can
 * refuse it. So the `#` of another level stays in the text.
 *
 * @param levels - The heading levels the field offers.
 * @returns The transformer, or none for a field without a level.
 */
const listHeadingTransformers = (
  levels: readonly RichTextHeadingLevel[]
): ElementTransformer[] => {
  // An expression of no level would match every line that starts with a space.
  if (!levels.length) {
    return []
  }

  const marks = levels.map((level) => "#".repeat(Number(level.slice(1))))

  return [{ ...HEADING, regExp: new RegExp(`^(${marks.join("|")})\\s`) }]
}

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
  markdownTransformers: ({ props }) =>
    listHeadingTransformers(props.enabledHeadingSizes),
}
