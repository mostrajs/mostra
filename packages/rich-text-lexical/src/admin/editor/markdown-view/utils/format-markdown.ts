import { $convertToMarkdownString, type Transformer } from "@lexical/markdown"
import type { LexicalEditor } from "lexical"

/**
 * Writes the editor's document as Markdown. It changes nothing in the editor.
 *
 * @param editor - The field's editor.
 * @param transformers - What it writes with: every feature's Markdown, whatever the field allows, so
 * what the field lacks is written too. Underline, subscript and superscript have no Markdown, so their
 * text is written without them.
 * @returns The Markdown.
 */
export const formatMarkdown = (
  editor: LexicalEditor,
  transformers: Transformer[]
): string => editor.read(() => $convertToMarkdownString(transformers))
