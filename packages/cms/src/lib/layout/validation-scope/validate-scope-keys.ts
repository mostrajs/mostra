import { buildConfigError } from "../../config/build-config-error"
import { describeText } from "../../config/describe-text"
import type { ValidationScopeMode } from "../../config/types/collection"
import type { LayoutItemConfig } from "../../config/types/layout"
import type { ClientText } from "../../config/types/text"

/** A section or a layout node, as a JS config may write it: any of them with the key, of any value. */
type ScopeNode = {
  label?: ClientText
  fields?: unknown
  tabs?: ScopeNode[]
  validationScope?: unknown
}

/** The parts of a section that may be a validation scope of their own. */
const SCOPE_NODES = ["tab", "collapsible", "group"]

/**
 * Checks the `validationScope` of one node, if it has one.
 *
 * @param node - The node.
 * @param type - What the node is, as an error names it.
 * @param scope - What is checked together around it.
 * @param path - Where the config sits, for error messages.
 * @throws When the node takes no key, or its value is not `true`.
 */
const validateScopeKey = (
  node: ScopeNode,
  type: string,
  scope: ValidationScopeMode | "block",
  path: string
): void => {
  if (node.validationScope === undefined) {
    return
  }

  if (!SCOPE_NODES.includes(type)) {
    const subject = type === "tabs" ? "tabs take" : `a ${type} takes`

    throw buildConfigError(`${path}: ${subject} no "validationScope"`)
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

/**
 * Checks the `validationScope` of a node and of every node inside it.
 *
 * @param node - The node.
 * @param type - What the node is.
 * @param scope - What is checked together around it.
 * @param path - Where the config sits, for error messages.
 * @throws At the first key that does not fit.
 */
const validateNodeScopes = (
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

/**
 * Checks every `validationScope` in a form's sections. Only a tab, a collapsible or a group takes it, as
 * `true`. None does where the whole document or a block is checked together.
 *
 * @param sections - The `admin.sections`, their texts prepared and their tree checked.
 * @param scope - What the collection checks together, or `block` for the sections of a block's card.
 * @param path - Where the config sits, for error messages.
 * @throws At the first key that does not fit.
 */
export const validateScopeKeys = (
  sections: ScopeNode[],
  scope: ValidationScopeMode | "block",
  path: string
): void => {
  for (const section of sections) {
    validateNodeScopes(section, "section", scope, path)
  }
}
