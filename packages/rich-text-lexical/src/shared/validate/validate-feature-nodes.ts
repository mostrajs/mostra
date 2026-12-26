import { FEATURE_DEFINITIONS } from "../features/feature-definitions"
import type { ResolvedRichTextFeature } from "../types/feature"
import { pushError } from "./push-error"
import type { ValidationContext } from "./types/validation-context"
import type { RichTextNode } from "../types/document"
import type { RichTextFeatureDefinition } from "../types/feature-definition"
import type { NodePath } from "./types/validation-error"

/**
 * Runs the check of each of the field's features owning a node against the feature's options: a
 * heading level among its sizes, a link its policy allows, opening in this tab or a new one.
 *
 * @param context - The check, with its errors.
 * @param node - The node.
 * @param path - Its path.
 * @param features - The field's features owning the node.
 */
export const validateFeatureNodes = (
  context: ValidationContext,
  node: RichTextNode,
  path: NodePath,
  features: readonly ResolvedRichTextFeature[]
): void => {
  for (const feature of features) {
    const definition = FEATURE_DEFINITIONS[
      feature.key
    ] as RichTextFeatureDefinition

    definition
      .findNodeErrors?.(node, feature.props as never)
      .forEach((message) => pushError(context, path, message))
  }
}
