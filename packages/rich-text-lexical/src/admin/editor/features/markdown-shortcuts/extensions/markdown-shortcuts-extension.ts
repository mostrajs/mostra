import { registerMarkdownShortcuts, type Transformer } from "@lexical/markdown"
import { defineExtension, type LexicalEditor, safeCast } from "lexical"

/** What the shortcuts may make: the shortcuts of the field's features. */
export type MarkdownShortcutsConfig = {
  transformers: Transformer[]
}

/**
 * Registers the Markdown shortcuts of the field's features.
 *
 * @param editor - The editor.
 * @param config - The shortcuts of the field's features.
 * @returns What unregisters them.
 */
const registerFieldMarkdownShortcuts = (
  editor: LexicalEditor,
  { transformers }: MarkdownShortcutsConfig
): (() => void) => registerMarkdownShortcuts(editor, transformers)

/**
 * Turns Markdown typed into the editor into what the field allows: `## ` into a heading of a level it
 * offers, `> ` into a quote, `- ` and `1. ` into lists, and `**bold**`, `*italic*`, `~~struck~~` and
 * `` `code` `` into text formats. A shortcut of a feature the field lacks stays as typed.
 */
export const MarkdownShortcutsExtension = defineExtension({
  name: "@mostrajs/cms/markdown-shortcuts",
  config: safeCast<MarkdownShortcutsConfig>({ transformers: [] }),
  register: registerFieldMarkdownShortcuts,
})
