import { configExtension } from "lexical"
import type { EditorFeature } from "../types/editor-feature"
import { MarkdownPasteExtension } from "./extensions/markdown-paste-extension"
import { MarkdownShortcutsExtension } from "./extensions/markdown-shortcuts-extension"

/**
 * Typed and pasted Markdown, made into what the Markdown of the field's features makes. A text-match
 * transformer, such as `LINK`, is left out: it makes its node itself, so a typed link would skip the
 * link policy that `LinkExtension`'s `validateUrl` and the link popover check. Only the Markdown view
 * reads it, and the server checks the document on a save.
 */
export const MARKDOWN_SHORTCUTS_EDITOR_FEATURE: EditorFeature<"markdownShortcuts"> =
  {
    key: "markdownShortcuts",
    extensions: ({ markdownTransformers }) => {
      const transformers = markdownTransformers.filter(
        ({ type }) => type !== "text-match"
      )

      return [
        configExtension(MarkdownShortcutsExtension, { transformers }),
        configExtension(MarkdownPasteExtension, { transformers }),
      ]
    },
  }
