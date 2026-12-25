import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext"
import { ChevronDownMini } from "@medusajs/icons"
import { Button, DropdownMenu } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../../../hooks/use-manager-form-fields-translation"
import type { EditorItemProps } from "../../types/editor-item"
import { buildBlockTypeOptions } from "../utils/build-block-type-options"
import { $applyBlockType } from "./utils/apply-block-type"
import type { RichTextBlockType } from "../../types/block-type"

type BlockTypeMenuProps = EditorItemProps

/**
 * The menu turning the selected blocks into a paragraph, a heading of one of the field's levels, or a
 * quote. Its button names the current block, one the field does not allow included; it is disabled in a
 * list, which the list buttons turn back into paragraphs.
 *
 * @param props - What every editor item gets; it reads the block types of the field's features
 * and the block the selection sits in.
 */
export const BlockTypeMenu = ({
  settings,
  selection,
  disabled,
}: BlockTypeMenuProps) => {
  const [editor] = useLexicalComposerContext()
  const { t } = useManagerFormFieldsTranslation()
  const currentBlock = selection.block
  const { options } = buildBlockTypeOptions(settings, currentBlock)
  const shownBlockType =
    currentBlock === null || currentBlock === "list"
      ? "paragraph"
      : currentBlock

  /**
   * Names a block type in the menu.
   *
   * @param type - The block type.
   * @returns Its label.
   */
  const formatBlockTypeLabel = (type: RichTextBlockType): string =>
    type === "paragraph" || type === "quote"
      ? t(`richText.${type}`)
      : t("richText.heading", { level: type.slice(1) })

  /**
   * Turns the selected blocks into the chosen type, then gives the editor its focus back.
   *
   * @param type - The chosen block type.
   */
  const applyBlockType = (type: RichTextBlockType) => {
    editor.update(() => $applyBlockType(type))
    editor.focus()
  }

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <Button
          size="small"
          variant="transparent"
          type="button"
          disabled={disabled || currentBlock === "list"}
          aria-label={t("richText.blockType")}
          className="gap-x-1"
        >
          {formatBlockTypeLabel(shownBlockType)}
          <ChevronDownMini />
        </Button>
      </DropdownMenu.Trigger>
      {/* The editor takes the focus back, so the menu does not return it to its button. */}
      <DropdownMenu.Content
        // `z-50` lifts it above the editor in full screen, which takes the same layer.
        className="z-50"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {options.map((type) => (
          <DropdownMenu.Item key={type} onClick={() => applyBlockType(type)}>
            {formatBlockTypeLabel(type)}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}
