import type { ScopeNode } from "../admin-shared/types/validation-scope"
import type { LayoutContainer } from "../types/layout-container"
import {
  ValidationScopeMode,
  buildConfigError,
  describeText,
  type ClientText,
} from "../../config"
import { SCOPE_NODES } from "../constants/scope-nodes"
import { formatNodeName } from "../utils/format-node-name"
import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"

/**
 * Checks the `validationScope` of one node, if it has one.
 *
 * @param node - The node.
 * @param type - What the node is, as an error names it.
 * @param scopeMode - What the collection checks together around it, or `null` in a block, which a save
 *   checks whole.
 * @param path - Where the config sits, for error messages.
 * @throws When the node takes no key, or its value is not `true`.
 */
export const validateScopeKey = (
  node: ScopeNode,
  type: LayoutContainer,
  scopeMode: ValidationScopeMode | null,
  path: string
): void => {
  if (node.validationScope === undefined) {
    return
  }

  if (!SCOPE_NODES.includes(type)) {
    const verb = type === LayoutNodeType.TABS ? "take" : "takes"

    throw buildConfigError(
      `${path}: ${formatNodeName(type)} ${verb} no "validationScope"`
    )
  }

  const where = `${path}: a ${type} "${describeText(node.label as ClientText)}"`

  if (scopeMode === null) {
    throw buildConfigError(
      `${where} takes no "validationScope", as a block is checked whole`
    )
  }

  if (node.validationScope !== true) {
    throw buildConfigError(`${where} takes "validationScope" true only`)
  }

  if (scopeMode === ValidationScopeMode.DOCUMENT) {
    throw buildConfigError(
      `${where} takes no "validationScope", as the collection checks the whole document`
    )
  }
}
