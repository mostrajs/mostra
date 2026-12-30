import { ActionMenu } from "@medusajs/dashboard/components"
import { ArrowDownMini, ArrowUpMini, Trash } from "@medusajs/icons"
import { useManagerFormFieldsTranslation } from "../../../../i18n/hooks/use-manager-form-fields-translation"
import { useFormLock } from "../../../hooks/use-form-lock"

type BlockActionMenuProps = {
  index: number
  /** How many items the list holds. */
  blockCount: number
  /** Whether the item can be moved. An item of a type the list does not offer can only be removed. */
  canMove: boolean
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}

/**
 * The menu of a block's card, which moves the item up or down and removes it. Its actions are disabled while
 * the form is locked.
 *
 * @param props - The item's index, the list's size, whether the item can be moved, and the callbacks that
 * move and remove it.
 */
export const BlockActionMenu = ({
  index,
  blockCount,
  canMove,
  onMove,
  onRemove,
}: BlockActionMenuProps) => {
  const { t } = useManagerFormFieldsTranslation()
  const isLocked = useFormLock()
  const moveActions = [
    {
      icon: <ArrowUpMini />,
      label: t("blocks.moveUp"),
      disabled: isLocked || index === 0,
      onClick: () => onMove(index, index - 1),
    },
    {
      icon: <ArrowDownMini />,
      label: t("blocks.moveDown"),
      disabled: isLocked || index === blockCount - 1,
      onClick: () => onMove(index, index + 1),
    },
  ]
  const removeActions = [
    {
      icon: <Trash />,
      label: t("actions.remove"),
      disabled: isLocked,
      onClick: () => onRemove(index),
    },
  ]
  const groups = [{ actions: removeActions }]

  if (canMove) {
    groups.unshift({ actions: moveActions })
  }

  return <ActionMenu groups={groups} />
}
