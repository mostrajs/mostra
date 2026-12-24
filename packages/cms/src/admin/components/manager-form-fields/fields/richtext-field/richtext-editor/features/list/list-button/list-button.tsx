import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
} from "@lexical/list"
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { ListBullet } from "@medusajs/icons"
import { useManagerFormFieldsTranslation } from "../../../../../../hooks/use-manager-form-fields-translation"
import type { EditorItemProps } from "../../../types/editor-item"
import { ToolbarButton } from "../../../toolbar-button"
import { RichTextListType } from "../../../../../../../../../shared/rich-text/constants/list-type"

type ListButtonProps = EditorItemProps & {
  /** The list it makes: bulleted or numbered. */
  listType: RichTextListType
}

/**
 * The button of a bulleted or a numbered list: it turns the selected blocks into its list, is pressed
 * while the selection sits in one, and turns that list back into paragraphs when pressed.
 *
 * @param props - What every editor item gets, and the list's type; it reads the list the selection
 * sits in.
 */
export const ListButton = ({
  listType,
  selection,
  disabled,
}: ListButtonProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()
  const isBullet = listType === RichTextListType.BULLET
  const pressed = selection.listType === listType

  return (
    <ToolbarButton
      label={isBullet ? t("richText.bulletList") : t("richText.numberedList")}
      pressed={pressed}
      disabled={disabled}
      onClick={() => {
        if (pressed) {
          editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined)
        } else {
          editor.dispatchCommand(
            isBullet
              ? INSERT_UNORDERED_LIST_COMMAND
              : INSERT_ORDERED_LIST_COMMAND,
            undefined
          )
        }
      }}
    >
      {isBullet ? (
        <ListBullet />
      ) : (
        <span className="txt-compact-xsmall-plus">1.</span>
      )}
    </ToolbarButton>
  )
}
