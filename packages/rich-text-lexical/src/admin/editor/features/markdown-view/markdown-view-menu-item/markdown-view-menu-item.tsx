import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { DropdownMenu } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "@mostrajs/admin-ui"
import { useEditorView } from "../../../hooks/use-editor-view"
import { formatMarkdown } from "../../../markdown-view/utils/format-markdown"
import type { EditorItemProps } from "../../../types/editor-item"
import { listAllFeatureMarkdownTransformers } from "../../utils/list-all-feature-markdown-transformers"

type MarkdownViewMenuItemProps = EditorItemProps

/**
 * The "Actions" menu's way into the Markdown view, and back to rich text from it. Neither changes the
 * document: opening the view writes it as Markdown, and the view reads the text back at each edit.
 *
 * @param props - What every editor item gets. It reads the view and `disabled`.
 */
export const MarkdownViewMenuItem = ({
  view,
  disabled,
}: MarkdownViewMenuItemProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()
  const { setMarkdown } = useEditorView()
  const isMarkdownView = view === "markdown"

  /**
   * Opens the Markdown view on the document, or leaves it for rich text.
   */
  const handleSelect = () => {
    if (isMarkdownView) {
      setMarkdown(null)

      return
    }

    setMarkdown(formatMarkdown(editor, listAllFeatureMarkdownTransformers()))
  }

  return (
    <DropdownMenu.Item disabled={disabled} onSelect={handleSelect}>
      {isMarkdownView
        ? t("richText.editAsRichText")
        : t("richText.editAsMarkdown")}
    </DropdownMenu.Item>
  )
}
