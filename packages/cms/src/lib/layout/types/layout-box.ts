import type { ConfigText } from "../../config/types/text"
import type { LayoutItemConfig } from "../../config/types/layout"

/** A node that holds items under a label: a section, a tab, a group, a collapsible. */
export type LayoutBox = {
  label?: ConfigText
  description?: ConfigText
  fields?: LayoutItemConfig[]
}
