import { $convertFromMarkdownString, type Transformer } from "@lexical/markdown"
import {
  $setSelection,
  type HISTORY_MERGE_TAG,
  type HISTORY_PUSH_TAG,
  type LexicalEditor,
} from "lexical"
import { escapeUnreadMarks } from "../../utils/escape-unread-marks"

/**
 * Reads a Markdown text into the editor's document with what the field's features read, replacing
 * what it held. It leaves no selection, which would move the browser's into the hidden editable area.
 *
 * The Markdown view reads its first change with `HISTORY_PUSH_TAG`, which gives the visit a history
 * entry of its own, and each later one with `HISTORY_MERGE_TAG`, which merges it into that entry. One
 * undo returns the document from before the view.
 *
 * @param editor - The field's editor.
 * @param markdown - The text.
 * @param transformers - What the field's features read back: their shortcuts and a link.
 * @param historyTag - How the update joins the history.
 */
export const applyMarkdown = (
  editor: LexicalEditor,
  markdown: string,
  transformers: Transformer[],
  historyTag: typeof HISTORY_PUSH_TAG | typeof HISTORY_MERGE_TAG
) => {
  editor.update(
    () => {
      $convertFromMarkdownString(
        escapeUnreadMarks(markdown, transformers),
        transformers
      )
      $setSelection(null)
    },
    { tag: historyTag, discrete: true }
  )
}
