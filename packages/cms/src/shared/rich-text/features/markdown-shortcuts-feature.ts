import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * The Markdown shortcuts: Markdown typed or pasted turns into what the field's other features allow.
 * It works in the editor only, so a document holds nothing of it.
 *
 * @returns The feature.
 */
export const MarkdownShortcutsFeature =
  (): RichTextFeatureOf<"markdownShortcuts"> => ({
    key: "markdownShortcuts",
    props: {},
  })

/** What the check of a document and the editor read for `markdownShortcuts`: no node and no format. */
export const MARKDOWN_SHORTCUTS_FEATURE_DEFINITION: RichTextFeatureDefinition<"markdownShortcuts"> =
  {
    key: "markdownShortcuts",
    nodeTypes: [],
  }
