import { EllipsisHorizontal } from "@medusajs/icons"
import { DropdownMenu, IconButton } from "@medusajs/ui"
import { useManagerFormFieldsTranslation } from "../../../../../hooks/use-manager-form-fields-translation"
import type { EditorItem, EditorItemContext } from "../../types/editor-item"
import { isItemDisabled } from "../utils/is-item-disabled"

type ActionsMenuProps = EditorItemContext & {
  /** The shown items of `placement: "actions"`, in their order. */
  items: EditorItem[]
  /** Whether the field is disabled. */
  disabled?: boolean
}

/**
 * The "Actions" menu at the end of the toolbar, holding the items the field's features place there. Each item is
 * disabled outside its views, or in a disabled field unless it works read-only, and the trigger when
 * every item is. It is built from `DropdownMenu` rather than the dashboard's `ActionMenu`, which hands
 * its content no `className`: the content takes `z-50` to show above the full-screen layer, and gives
 * the focus back to no trigger, as an action moves it itself.
 *
 * @param props - The field's settings, the selection, the view, the action items, and whether the field
 * is disabled.
 */
export const ActionsMenu = ({
  items,
  disabled,
  ...context
}: ActionsMenuProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const label = t("richText.actions")
  const itemStates = items.map((item) => ({
    item,
    disabled: isItemDisabled(item, context.view, disabled),
  }))

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <IconButton
          size="small"
          variant="transparent"
          type="button"
          title={label}
          aria-label={label}
          disabled={itemStates.every((state) => state.disabled)}
        >
          <EllipsisHorizontal />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        // `z-50` lifts it above the editor in full screen, which takes the same layer.
        className="z-50"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {itemStates.map(({ item, disabled: itemDisabled }) => (
          <item.Component key={item.key} {...context} disabled={itemDisabled} />
        ))}
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}
