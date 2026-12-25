import type { Transformer } from "@lexical/markdown"
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { HISTORY_MERGE_TAG } from "lexical"
import { useEffect, useRef } from "react"
import { EDITOR_MIN_HEIGHT } from "../../constants/editor-height"
import type { FormControlAttributes } from "../../../types/input-props"
import { useEditorView } from "../hooks/use-editor-view"
import { useTextAreaHeight } from "./hooks/use-text-area-height"
import { applyMarkdown } from "./utils/apply-markdown"

type MarkdownViewProps = FormControlAttributes & {
  /** What the field's features read, which the text is read back with. */
  transformers: Transformer[]
  /** Whether the field is disabled, which leaves the text read-only. */
  disabled?: boolean
  onBlur: () => void
}

/**
 * The Markdown view's text area, in place of the editable area. Each change is read back into the
 * editor's document at once, so the form always holds what the text says. It takes the focus when it
 * opens and gives it back to the editable area when it closes. It grows with its text, and takes the
 * attributes `Form.Control` hands the field.
 *
 * @param props - What the field's features read, whether it is disabled, its blur handler, and what `Form.Control`
 * hands it.
 */
export const MarkdownView = ({
  transformers,
  disabled,
  onBlur,
  ...controlAttributes
}: MarkdownViewProps) => {
  const [editor] = useLexicalComposerContext()
  const { markdown, setMarkdown } = useEditorView()
  const textAreaRef = useRef<HTMLTextAreaElement>(null)
  const text = markdown ?? ""

  useTextAreaHeight(textAreaRef, text, EDITOR_MIN_HEIGHT)

  // The focus comes in when the view opens, and goes back to the editable area when it closes.
  useEffect(() => {
    textAreaRef.current?.focus()

    return () => editor.focus()
  }, [editor])

  return (
    <textarea
      {...controlAttributes}
      ref={textAreaRef}
      value={text}
      readOnly={disabled}
      onBlur={onBlur}
      onChange={(event) => {
        applyMarkdown(
          editor,
          event.target.value,
          transformers,
          HISTORY_MERGE_TAG
        )
        setMarkdown(event.target.value)
      }}
      className="txt-small text-ui-fg-base block w-full resize-none bg-transparent px-3 py-2 outline-none"
    />
  )
}
