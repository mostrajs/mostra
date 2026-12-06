import type { LayoutContainer } from "../types/layout-container"

/**
 * The node types each container takes. Nesting goes one way, tabs to collapsible to group to row; tabs
 * hold tabs rather than items, and a row and a component take field names only. A component stands
 * where a field does, a row and another component aside.
 */
export const CONTAINER_CHILDREN: Record<LayoutContainer, LayoutContainer[]> = {
  section: ["group", "row", "collapsible", "tabs", "component"],
  tab: ["group", "row", "collapsible", "component"],
  collapsible: ["group", "row", "component"],
  group: ["row", "component"],
  row: [],
  component: [],
  tabs: [],
}
