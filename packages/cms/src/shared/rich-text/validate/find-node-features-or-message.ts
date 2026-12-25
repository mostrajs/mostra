import { UNOWNED_NODE_MESSAGES } from "./constants/validation-messages"
import { FEATURE_DEFINITIONS } from "../features/feature-definitions"
import { findFeature } from "../utils/find-feature"
import type { ResolvedRichTextFeature } from "../types/feature"
import type { ValidationContext } from "./types/validation-context"
import { UNREADABLE_NODE_MESSAGE } from "../constants/unreadable-node"
import type { RichTextNode } from "../types/document"
import type { RichTextFeatureDefinition } from "../types/feature-definition"
import { PLAIN_TYPES } from "./constants/node-types"

/** Every built-in feature's definition. */
const DEFINITIONS = Object.values(
  FEATURE_DEFINITIONS
) as RichTextFeatureDefinition[]

/**
 * Finds the field's features owning a node, or the error refusing it: a type no feature registers, a
 * node of a registered type none owns, such as a list of another `listType`, or one owned only by
 * features the field lacks.
 *
 * @param context - The check, with its errors.
 * @param node - The node.
 * @returns The field's features owning it, none for a plain node, or the message refusing it.
 */
export const findNodeFeaturesOrMessage = (
  context: ValidationContext,
  node: RichTextNode
): readonly ResolvedRichTextFeature[] | string => {
  const { type } = node
  const registeringDefinitions = DEFINITIONS.filter((definition) =>
    definition.nodeTypes.includes(type)
  )

  if (!registeringDefinitions.length) {
    return PLAIN_TYPES.includes(type)
      ? []
      : `Remove the "${type}" element: this field does not allow it`
  }

  const owningDefinitions = registeringDefinitions.filter(
    (definition) => definition.ownsNode?.(node) ?? true
  )

  if (!owningDefinitions.length) {
    return UNOWNED_NODE_MESSAGES[type] ?? UNREADABLE_NODE_MESSAGE
  }

  const features = owningDefinitions
    .map((definition) => findFeature(context.settings.features, definition.key))
    .filter((feature): feature is ResolvedRichTextFeature => !!feature)

  return features.length ? features : owningDefinitions[0].notAllowedMessage!
}
