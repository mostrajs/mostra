import type { EditorFeature } from "../types/editor-feature"
import { MarkdownViewMenuItem } from "./markdown-view-menu-item"

/** The way into the Markdown view and back, in the "Actions" menu of a field with the feature. */
export const MARKDOWN_VIEW_EDITOR_FEATURE: EditorFeature<"markdownView"> = {
  key: "markdownView",
  items: [
    {
      key: "markdownView",
      placement: "actions",
      views: ["richText", "markdown"],
      // A field turned disabled with the view open still leads back to rich text.
      readOnly: ["markdown"],
      Component: MarkdownViewMenuItem,
    },
  ],
}
