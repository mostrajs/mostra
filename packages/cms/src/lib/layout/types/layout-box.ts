import type { ConfigText, LayoutItemConfig } from "../../config"

/** A node that holds items under a label: a section, a tab, a group, a collapsible. */
export type LayoutBox = {
  label?: ConfigText
  description?: ConfigText
  fields?: LayoutItemConfig[]
}
