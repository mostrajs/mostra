import type { ScopeNode } from "../types/validation-scope"
import type { ValidationScopeMode } from "../../config/types/collection"
import { validateScopeKey } from "./validate-scope-key"
import type { LayoutItemConfig } from "../../config/types/layout"
import type { ClientText } from "../../config/types/text"

/**
 * Checks the `validationScope` of a node and of every node inside it.
 *
 * @param node - The node.
 * @param type - What the node is.
 * @param scope - What is checked together around it.
 * @param path - Where the config sits, for error messages.
 * @throws At the first key that does not fit.
 */
export const validateNodeScopes = (
  node: ScopeNode,
  type: string,
  scope: ValidationScopeMode | "block",
  path: string
): void => {
  validateScopeKey(node, type, scope, path)

  for (const tab of node.tabs ?? []) {
    validateNodeScopes(tab, "tab", scope, path)
  }

  // A component node may map its keys to names, and holds no node either way.
  if (!Array.isArray(node.fields)) {
    return
  }

  for (const item of node.fields as LayoutItemConfig<ClientText>[]) {
    if (typeof item !== "string") {
      validateNodeScopes(item, item.type, scope, path)
    }
  }
}
