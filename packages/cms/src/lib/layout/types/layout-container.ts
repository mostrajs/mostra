import type { ClientText } from "../../config/types/text"
import type { LayoutItemConfig } from "../../config/types/layout"

/** What lays fields out: a section, a tab of its tabs, or a node in one. */
export type LayoutContainer =
  "section" | "tab" | Exclude<LayoutItemConfig<ClientText>, string>["type"]
