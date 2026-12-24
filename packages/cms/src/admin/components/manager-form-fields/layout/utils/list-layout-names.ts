import type { LayoutItemConfig } from "../types/layout-config"
import { listComponentItems } from "./list-component-items"
import { LayoutNodeType } from "../../../../../shared/layout/constants/layout-node-type"

/**
 * Lists the item names a layout holds, through its nodes and their tabs, a component node's whether listed
 * or mapped to keys.
 *
 * @param items - The layout.
 * @returns The names, in the order shown.
 */
export const collectLayoutNames = (items: LayoutItemConfig[]): string[] =>
  items.flatMap((item) => {
    if (typeof item === "string") {
      return [item]
    }

    if (item.type === LayoutNodeType.COMPONENT) {
      return listComponentItems(item).map(({ name }) => name)
    }

    return item.type === LayoutNodeType.TABS
      ? item.tabs.flatMap((tab) => collectLayoutNames(tab.fields))
      : collectLayoutNames(item.fields)
  })
