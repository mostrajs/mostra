import type { ResolvedRichTextFeature } from "../../shared/types/feature"
import { validateFeatureList } from "./validate-feature-list"
import { prepareRichTextFeature } from "./prepare-rich-text-feature"

/**
 * Resolves a list of features: each resolved, and of two with one key the last kept, at its own
 * position.
 *
 * @param features - The list, as the options or their function give it.
 * @returns The features, resolved.
 * @throws When the value is not a list, or a feature cannot be used.
 */
export const prepareRichTextFeatureList = (
  features: unknown
): readonly ResolvedRichTextFeature[] => {
  const resolvedFeatures = validateFeatureList(features).map((feature) =>
    prepareRichTextFeature(feature)
  )

  return resolvedFeatures.filter(
    (feature, index) =>
      !resolvedFeatures
        .slice(index + 1)
        .some((later) => later.key === feature.key)
  )
}
