import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * The Markdown view: the field edited as Markdown in a text area, from the editor's "Actions" menu,
 * and saved as the same document. It works in the editor only, so a document holds nothing of it.
 * It is not among the default features.
 *
 * @returns The feature.
 */
export const MarkdownViewFeature = (): RichTextFeatureOf<"markdownView"> => ({
  key: "markdownView",
  props: {},
})

/** What the check of a document and the editor read for `markdownView`: no node and no format. */
export const MARKDOWN_VIEW_FEATURE_DEFINITION: RichTextFeatureDefinition<"markdownView"> =
  {
    key: "markdownView",
    nodeTypes: [],
  }
