import { QUOTE } from "@lexical/markdown"
import type { EditorFeature } from "../types/editor-feature"

/**
 * Quotes, which `RichTextExtension` registers: their class, `border-l-4` as the dashboard holds no
 * `border-l-2`, the quote in the block type menu, and `>`.
 */
export const BLOCKQUOTE_EDITOR_FEATURE: EditorFeature<"blockquote"> = {
  key: "blockquote",
  theme: {
    quote: "border-ui-border-strong text-ui-fg-subtle mb-2 border-l-4 pl-3",
  },
  blockTypes: () => ["quote"],
  markdownTransformers: () => [QUOTE],
}
