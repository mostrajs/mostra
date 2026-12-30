import {
  $generateNodesFromMarkdownString,
  type Transformer,
} from "@lexical/markdown"
import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  defineExtension,
  type LexicalEditor,
  PASTE_COMMAND,
  safeCast,
} from "lexical"
import { escapeUnreadMarks } from "../../../utils/escape-unread-marks"

/** What a paste may make: the shortcuts of the field's features. */
export type MarkdownPasteConfig = {
  transformers: Transformer[]
}

/** The clipboard type of a copy from a Lexical editor, which Lexical pastes as it was. */
const LEXICAL_CLIPBOARD_TYPE = "application/x-lexical-editor"

/**
 * Tells whether pasted text holds Markdown the field turns into something. A line a block shortcut
 * starts, or a paired mark such as `**`, always counts. Beside HTML, which a browser or an editor puts
 * on the clipboard with the plain text, nothing else counts, so a copied page keeps its links and
 * formats. Without HTML, several lines or a single-character mark count too. A single line without any
 * is left to Lexical, so a URL pasted over a selection still makes a link.
 *
 * @param text - The pasted text.
 * @param transformers - The field's transformers.
 * @param hasHtml - Whether the clipboard holds HTML too.
 * @returns Whether the paste is read as Markdown.
 */
const hasMarkdown = (
  text: string,
  transformers: Transformer[],
  hasHtml: boolean
): boolean => {
  const lines = text.split("\n")

  return (
    (!hasHtml && lines.length > 1) ||
    transformers.some((transformer) => {
      if (transformer.type === "element") {
        return lines.some((line) => transformer.regExp.test(line))
      }

      return (
        transformer.type === "text-format" &&
        (!hasHtml || transformer.tag.length > 1 || transformer.tag === "`") &&
        text.includes(transformer.tag)
      )
    })
  )
}

/**
 * Registers the paste handler, which takes a paste of plain text holding Markdown and inserts what the
 * field's transformers make of it.
 *
 * @param editor - The editor.
 * @param config - The shortcuts of the field's features.
 * @returns What unregisters it.
 */
const registerMarkdownPaste = (
  editor: LexicalEditor,
  { transformers }: MarkdownPasteConfig
): (() => void) =>
  editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const clipboard = "clipboardData" in event ? event.clipboardData : null
      const text = clipboard?.getData("text/plain") ?? ""
      const selection = $getSelection()

      if (
        !clipboard ||
        clipboard.getData(LEXICAL_CLIPBOARD_TYPE) !== "" ||
        !$isRangeSelection(selection) ||
        !hasMarkdown(text, transformers, clipboard.getData("text/html") !== "")
      ) {
        return false
      }

      event.preventDefault()
      selection.insertNodes(
        $generateNodesFromMarkdownString(
          escapeUnreadMarks(text, transformers),
          transformers
        )
      )

      return true
    },
    COMMAND_PRIORITY_LOW
  )

/**
 * Turns Markdown in pasted text, from a text editor, a Markdown file or a page showing Markdown, into
 * what the field allows, as the shortcuts turn what is typed. A paste whose text holds no Markdown, and
 * one copied from a Lexical editor, is left to Lexical.
 */
export const MarkdownPasteExtension = defineExtension({
  name: "@mostrajs/cms/markdown-paste",
  config: safeCast<MarkdownPasteConfig>({ transformers: [] }),
  register: registerMarkdownPaste,
})
