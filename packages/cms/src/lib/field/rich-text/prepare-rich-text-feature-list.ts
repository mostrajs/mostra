import type { ResolvedRichTextFeature } from "../../../shared/rich-text/types/feature"
import { validateFeatureList } from "./validate-feature-list"
import { prepareRichTextFeature } from "./prepare-rich-text-feature"

/**
 * Resolves a list of features: each resolved, and of two with one key the last kept, at its own
 * position.
 *
 * @param features - The list, as the config or its function gives it.
 * @param path - Where the list sits, for error messages.
 * @returns The features, resolved.
 * @throws When the value is not a list, or a feature cannot be used.
 */
export const prepareRichTextFeatureList = (
  features: unknown,
  path: string
): readonly ResolvedRichTextFeature[] => {
  const resolvedFeatures = validateFeatureList(features, path).map((feature) =>
    prepareRichTextFeature(feature, path)
  )

  return resolvedFeatures.filter(
    (feature, index) =>
      !resolvedFeatures
        .slice(index + 1)
        .some((later) => later.key === feature.key)
  )
}
