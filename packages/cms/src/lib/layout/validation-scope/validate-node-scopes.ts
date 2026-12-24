import type { ScopeNode } from "../admin-shared/types/validation-scope"
import type {
  ValidationScopeMode,
  LayoutItemConfig,
  ClientText,
} from "../../config"
import type { LayoutContainer } from "../types/layout-container"
import { LayoutFrame } from "../constants/layout-frame"
import { validateScopeKey } from "./validate-scope-key"

/**
 * Checks the `validationScope` of a node and of every node inside it.
 *
 * @param node - The node.
 * @param type - What the node is.
 * @param scopeMode - What the collection checks together around it, or `null` in a block, which a save
 *   checks whole.
 * @param path - Where the config sits, for error messages.
 * @throws At the first key that does not fit.
 */
export const validateNodeScopes = (
  node: ScopeNode,
  type: LayoutContainer,
  scopeMode: ValidationScopeMode | null,
  path: string
): void => {
  validateScopeKey(node, type, scopeMode, path)

  for (const tab of node.tabs ?? []) {
    validateNodeScopes(tab, LayoutFrame.TAB, scopeMode, path)
  }

  // A component node may map its keys to names, and holds no node either way.
  if (!Array.isArray(node.fields)) {
    return
  }

  for (const item of node.fields as LayoutItemConfig<ClientText>[]) {
    if (typeof item !== "string") {
      validateNodeScopes(item, item.type, scopeMode, path)
    }
  }
}
