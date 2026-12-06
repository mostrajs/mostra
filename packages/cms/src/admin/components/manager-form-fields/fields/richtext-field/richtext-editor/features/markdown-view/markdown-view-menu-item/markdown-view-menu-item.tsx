import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { DropdownMenu } from "@medusajs/ui"
import { HISTORY_PUSH_TAG } from "lexical"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"
import { useEditorView } from "../../../hooks/use-editor-view"
import { applyMarkdown } from "../../../markdown-view/utils/apply-markdown"
import { formatMarkdown } from "../../../markdown-view/utils/format-markdown"
import type { EditorItemProps } from "../../../types/editor-item"
import { listAllFeatureMarkdown } from "../../utils/list-all-feature-markdown"
import { listFeatureMarkdown } from "../../utils/list-feature-markdown"

/**
 * The "Actions" menu's way into the Markdown view, and back to rich text from it. Opening the view writes
 * the document as Markdown and reads it straight back, so formats Markdown cannot write are dropped
 * then; leaving it converts nothing, as the document is already current.
 *
 * @param props - What every editor item gets; it reads the field's features, the view and `disabled`.
 */
export const MarkdownViewMenuItem = ({
  settings,
  view,
  disabled,
}: EditorItemProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()
  const { setMarkdown } = useEditorView()
  const isMarkdownView = view === "markdown"

  /**
   * Opens the Markdown view on the document, read straight back from the Markdown it shows, or leaves
   * it for rich text.
   */
  const onSelect = () => {
    if (isMarkdownView) {
      setMarkdown(null)

      return
    }

    const markdown = formatMarkdown(editor, listAllFeatureMarkdown())

    applyMarkdown(
      editor,
      markdown,
      listFeatureMarkdown(settings),
      HISTORY_PUSH_TAG
    )
    setMarkdown(markdown)
  }

  return (
    <DropdownMenu.Item disabled={disabled} onSelect={onSelect}>
      {isMarkdownView
        ? t("richText.editAsRichText")
        : t("richText.editAsMarkdown")}
    </DropdownMenu.Item>
  )
}
