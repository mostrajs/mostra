import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { FORMAT_TEXT_COMMAND } from "lexical"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"
import type { EditorItemProps } from "../../../types/editor-item"
import type { TextFormatButtonSpec } from "../../../types/text-format"
import { getTextFormat } from "../../../utils/get-text-format"
import { ToolbarButton } from "../../../toolbar-button"

type TextFormatButtonProps = EditorItemProps & {
  /** The format it toggles, and how the button shows it. */
  formatButton: TextFormatButtonSpec
}

/**
 * The button of one text format, pressed while the selection has the format.
 *
 * @param props - What every editor item gets, and the format; it reads the selection's formats.
 */
export const TextFormatButton = ({
  formatButton: { key, labelKey, glyph, glyphClassName, glyphStyle },
  selection,
  disabled,
}: TextFormatButtonProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()

  return (
    <ToolbarButton
      label={t(labelKey)}
      pressed={selection.formats[key]}
      disabled={disabled}
      onClick={() =>
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, getTextFormat(key))
      }
    >
      <span className={glyphClassName} style={glyphStyle}>
        {glyph}
      </span>
    </ToolbarButton>
  )
}
