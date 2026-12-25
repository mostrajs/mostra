import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"
import type { LayoutContainer } from "../types/layout-container"
import { LayoutFrame } from "./layout-frame"

/** The parts of a section that may be a validation scope of their own. */
export const SCOPE_NODES: LayoutContainer[] = [
  LayoutFrame.TAB,
  LayoutNodeType.COLLAPSIBLE,
  LayoutNodeType.GROUP,
]
