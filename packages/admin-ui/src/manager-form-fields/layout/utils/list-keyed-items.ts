import { listComponentItems } from "../../../shared/layout/list-component-items"
import type { LayoutComponentConfig } from "../../../shared/layout/types/layout-config"
import type { KeyedItem } from "../types/keyed-item"

/**
 * Lists the items a component node edits, each with the key its component reads it under.
 *
 * @param node - The node.
 * @param items - What the form shows. An item of the node that is not among them is left out.
 * @returns The items with their keys, in the node's order.
 */
export const listKeyedItems = <TItem extends { name: string }>(
  node: Pick<LayoutComponentConfig, "fields">,
  items: TItem[]
): KeyedItem<TItem>[] => {
  const keyedItems: KeyedItem<TItem>[] = []

  for (const { key, name } of listComponentItems(node)) {
    const item = items.find((candidate) => candidate.name === name)

    if (item) {
      keyedItems.push({ key, item })
    }
  }

  return keyedItems
}
