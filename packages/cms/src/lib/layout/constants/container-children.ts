import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"
import type { LayoutContainer } from "../types/layout-container"
import { LayoutFrame } from "./layout-frame"

const { ROW, GROUP, COMPONENT, COLLAPSIBLE, TABS } = LayoutNodeType

/**
 * The node types each container takes. Nesting goes one way, tabs to collapsible to group to row; tabs
 * hold tabs rather than items, and a row and a component take field names only. A component stands
 * where a field does, a row and another component aside.
 */
export const CONTAINER_CHILDREN: Record<
  LayoutContainer,
  `${LayoutNodeType}`[]
> = {
  [LayoutFrame.SECTION]: [GROUP, ROW, COLLAPSIBLE, TABS, COMPONENT],
  [LayoutFrame.TAB]: [GROUP, ROW, COLLAPSIBLE, COMPONENT],
  [COLLAPSIBLE]: [GROUP, ROW, COMPONENT],
  [GROUP]: [ROW, COMPONENT],
  [ROW]: [],
  [COMPONENT]: [],
  [TABS]: [],
}
