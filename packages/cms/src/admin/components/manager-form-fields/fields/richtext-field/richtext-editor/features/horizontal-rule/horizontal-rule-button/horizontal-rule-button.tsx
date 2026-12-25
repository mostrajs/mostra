import { INSERT_HORIZONTAL_RULE_COMMAND } from "@lexical/extension"
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { Minus } from "@medusajs/icons"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"
import type { EditorItemProps } from "../../../types/editor-item"
import { ToolbarButton } from "../../../toolbar-button"

type HorizontalRuleButtonProps = EditorItemProps

/**
 * The button that inserts a horizontal rule below the block the selection sits in, splitting a list
 * or a quote the selection sits in.
 *
 * @param props - What every editor item gets; it reads only `disabled`.
 */
export const HorizontalRuleButton = ({
  disabled,
}: HorizontalRuleButtonProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()

  return (
    <ToolbarButton
      label={t("richText.horizontalRule")}
      disabled={disabled}
      onClick={() =>
        editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)
      }
    >
      <Minus />
    </ToolbarButton>
  )
}
