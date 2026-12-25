import { createElement } from "react"
import type { EditorItem, EditorItemProps } from "../../types/editor-item"
import { ListButton } from "./list-button"
import { RichTextListType } from "../../../../../../../../shared/rich-text/constants/list-type"

/**
 * Builds the toolbar item of a list, in the toolbar's `list` group: its button, shown when the field
 * has its feature or the selection sits in its list, so a stored list can be removed.
 *
 * @param key - The list's feature.
 * @param listType - The list it makes.
 * @returns The item.
 */
export const buildListItem = (
  key: "unorderedList" | "orderedList",
  listType: RichTextListType
): EditorItem => ({
  key,
  placement: "toolbar",
  group: "list",
  isInSelection: (selection) => selection.listType === listType,
  // The item's component, bound to its list.
  Component: (props: EditorItemProps) =>
    createElement(ListButton, { ...props, listType }),
})
