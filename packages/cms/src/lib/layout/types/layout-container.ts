import type { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"
import type { LayoutFrame } from "../constants/layout-frame"

/** What lays fields out: a section, a tab of its tabs, or a node in one. */
export type LayoutContainer = LayoutFrame | `${LayoutNodeType}`
