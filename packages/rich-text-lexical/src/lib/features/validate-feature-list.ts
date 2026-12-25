/**
 * Checks that the features are a list.
 *
 * @param features - The list, as the options or their function give it.
 * @returns The list.
 * @throws When the value is not a list.
 */
export const validateFeatureList = (features: unknown): unknown[] => {
  if (!Array.isArray(features)) {
    throw new Error(
      `"features" must be a list of features, such as [BoldFeature(), LinkFeature()]`
    )
  }

  return features
}
