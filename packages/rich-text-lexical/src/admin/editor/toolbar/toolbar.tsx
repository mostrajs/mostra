import { Fragment } from "react"
import { useSelectionState } from "./hooks/use-selection-state"
import { isItemDisabled } from "./utils/is-item-disabled"
import { listEditorItems } from "./utils/list-editor-items"
import { ActionsMenu } from "./actions-menu"
import { useEditorView } from "../hooks/use-editor-view"
import type { RichTextSettings } from "../../../../../../../shared/rich-text/types/settings"

type ToolbarProps = {
  settings: RichTextSettings
  /** Whether the field is disabled. */
  disabled?: boolean
}

/**
 * The rich text toolbar: each editor item placed on it that shows for the field, the selection and the
 * view, in its order, then the "Actions" menu when one of its items shows, a separator between two
 * groups. It names no item itself: a feature's item joins through the registry. It
 * disables an item outside the views it works in, or in a disabled field unless the item works
 * read-only.
 *
 * @param props - The field's settings, and whether the field is disabled.
 */
export const Toolbar = ({ settings, disabled }: ToolbarProps) => {
  const selection = useSelectionState()
  const { view } = useEditorView()
  const context = { settings, selection, view }
  const shownItems = listEditorItems(context)
  const actions = shownItems.filter((item) => item.placement === "actions")
  const controls = [
    ...shownItems
      .filter((item) => item.placement === "toolbar")
      .map((item) => ({
        key: item.key,
        group: item.group ?? item.key,
        node: (
          <item.Component
            {...context}
            disabled={isItemDisabled(item, view, disabled)}
          />
        ),
      })),
    ...(actions.length > 0
      ? [
          {
            key: "actions",
            group: "actions",
            node: (
              <ActionsMenu {...context} items={actions} disabled={disabled} />
            ),
          },
        ]
      : []),
  ]

  return (
    <div className="flex flex-wrap items-center gap-x-1 border-b px-1 py-1">
      {controls.map(({ key, group, node }, index) => (
        <Fragment key={key}>
          {index > 0 && controls[index - 1].group !== group && (
            <div aria-hidden className="bg-ui-border-base mx-1 h-4 w-px" />
          )}
          {node}
        </Fragment>
      ))}
    </div>
  )
}
