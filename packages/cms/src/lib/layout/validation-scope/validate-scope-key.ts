import type { ScopeNode } from "../types/validation-scope"
import type { ValidationScopeMode } from "../../config/types/collection"
import { buildConfigError } from "../../config/build-config-error"
import { describeText } from "../../config/describe-text"
import type { ClientText } from "../../config/types/text"
import { SCOPE_NODES } from "../constants/scope-nodes"
import { formatNodeName } from "../utils/format-node-name"

/**
 * Checks the `validationScope` of one node, if it has one.
 *
 * @param node - The node.
 * @param type - What the node is, as an error names it.
 * @param scope - What is checked together around it.
 * @param path - Where the config sits, for error messages.
 * @throws When the node takes no key, or its value is not `true`.
 */
export const validateScopeKey = (
  node: ScopeNode,
  type: string,
  scope: ValidationScopeMode | "block",
  path: string
): void => {
  if (node.validationScope === undefined) {
    return
  }

  if (!SCOPE_NODES.includes(type)) {
    const verb = type === "tabs" ? "take" : "takes"

    throw buildConfigError(
      `${path}: ${formatNodeName(type)} ${verb} no "validationScope"`
    )
  }

  const where = `${path}: a ${type} "${describeText(node.label as ClientText)}"`

  if (scope === "block") {
    throw buildConfigError(
      `${where} takes no "validationScope", as a block is checked whole`
    )
  }

  if (node.validationScope !== true) {
    throw buildConfigError(`${where} takes "validationScope" true only`)
  }

  if (scope === "document") {
    throw buildConfigError(
      `${where} takes no "validationScope", as the collection checks the whole document`
    )
  }
}
