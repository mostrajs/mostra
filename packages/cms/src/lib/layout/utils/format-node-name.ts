import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"

/**
 * Names a layout node in an error message by its type.
 *
 * @param type - The node's type, of any value, as a JS config may give it.
 * @returns `tabs`, or the type with its article, such as `a row`.
 */
export const formatNodeName = (type: unknown): string =>
  type === LayoutNodeType.TABS ? "tabs" : `a ${String(type)}`
