import {
  DEPTH_MESSAGE,
  NOT_A_DOCUMENT_MESSAGE,
} from "./constants/validation-messages"
import { FEATURE_DEFINITIONS } from "../features/feature-definitions"
import { isDocument } from "../utils/is-document"
import { findNodeFeaturesOrMessage } from "./find-node-features-or-message"
import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import { validateElementAttributes } from "./validate-element-attributes"
import { validateFeatureNodes } from "./validate-feature-nodes"
import { validateTextNode } from "./validate-text-node"
import { MAX_DEPTH } from "../constants/max-depth"
import { UNREADABLE_NODE_MESSAGE } from "../constants/unreadable-node"
import type { RichTextNode } from "../types/document"
import type { RichTextSettings } from "../types/settings"
import type { RichTextError, NodePath } from "./types/validation-error"
import { CHILD_TYPES } from "./constants/node-types"

/**
 * Checks a node and everything it holds: a type the field's features allow, in a place its parent may
 * hold it, no deeper than `MAX_DEPTH`, passing the checks of the features owning it.
 *
 * @param context - The check, with its errors.
 * @param node - The node.
 * @param path - Its path.
 * @param parentType - The type of the node holding it.
 */
const validateNode = (
  context: ValidationContext,
  node: unknown,
  path: NodePath,
  parentType: string
): void => {
  if (
    typeof node !== "object" ||
    node === null ||
    typeof (node as RichTextNode).type !== "string"
  ) {
    pushError(context, path, UNREADABLE_NODE_MESSAGE)
    return
  }

  // A path is "root", then "children" and an index per level, so its length gives the node's depth.
  if ((path.length - 1) / 2 > MAX_DEPTH) {
    pushError(context, path, DEPTH_MESSAGE)
    return
  }

  const readableNode = node as RichTextNode
  const { type } = readableNode
  const features = findNodeFeaturesOrMessage(context, readableNode)

  if (typeof features === "string") {
    pushError(context, path, features)
    return
  }

  if (!CHILD_TYPES[parentType]?.includes(type)) {
    pushError(
      context,
      path,
      `Move the "${type}" element out of the "${parentType}" element`
    )
    return
  }

  // Lexical stores a tab as a text node of a type of its own.
  if (type === "text" || type === "tab") {
    validateTextNode(context, readableNode, path)
    return
  }

  validateFeatureNodes(context, readableNode, path, features)

  if (type in CHILD_TYPES) {
    validateElement(context, readableNode, path)
  }
}

/**
 * Checks an element's own attributes and each node it holds.
 *
 * @param context - The check, with its errors.
 * @param element - The element, the root included.
 * @param path - Its path.
 */
const validateElement = (
  context: ValidationContext,
  element: RichTextNode,
  path: NodePath
): void => {
  validateElementAttributes(context, element, path)

  if (!Array.isArray(element.children)) {
    pushError(context, path, UNREADABLE_NODE_MESSAGE)
    return
  }

  element.children.forEach((child, index) =>
    validateNode(context, child, [...path, "children", index], element.type)
  )
}

/**
 * Checks a rich text document against what its field allows, without Lexical. Every node is a type the
 * field's features allow, where its parent may hold it, and no deeper than `MAX_DEPTH`. No alignment,
 * no indent outside a list item, no inline CSS, and only the text formats of the field's features. A
 * heading level among the heading feature's sizes, a list of a list feature the field has, and a link
 * the link feature's policy allows, opening in this tab or a new one. Text without control characters
 * other than tab and line breaks. Nothing is changed: a document breaking a rule is refused.
 *
 * @param document - The document, or any value sent as one.
 * @param settings - The field's features, each with its options.
 * @returns Each error, at the node that breaks a rule; none for a document the field takes.
 */
export const validateDocument = (
  document: unknown,
  settings: RichTextSettings
): RichTextError[] => {
  if (!isDocument(document)) {
    return [{ path: [], message: NOT_A_DOCUMENT_MESSAGE }]
  }

  const context: ValidationContext = {
    settings,
    allowedFormatBits: settings.features.reduce(
      (bits, feature) =>
        bits | (FEATURE_DEFINITIONS[feature.key].formatBit ?? 0),
      0
    ),
    errors: [],
  }

  validateElement(context, document.root, ["root"])

  return context.errors
}
