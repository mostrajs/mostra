import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks that the features are a list.
 *
 * @param features - The list, as the config or its function gives it.
 * @param path - Where the list sits, for error messages.
 * @returns The list.
 * @throws When the value is not a list.
 */
export const validateFeatureList = (
  features: unknown,
  path: string
): unknown[] => {
  if (!Array.isArray(features)) {
    throw buildConfigError(
      `${path}: "features" must be a list of features, such as [BoldFeature(), LinkFeature()]`
    )
  }

  return features
}
