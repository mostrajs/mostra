import { FEATURE_DEFINITIONS } from "../../../shared/rich-text/features/feature-definitions"
import type { RichTextFeatureKey } from "../../../shared/rich-text/types/feature"
import { isPlainObject } from "./utils/is-plain-object"
import { buildConfigError } from "../../config/build-config-error"

/** Every built-in feature's key. */
const FEATURE_KEYS = Object.keys(FEATURE_DEFINITIONS) as RichTextFeatureKey[]

/**
 * Checks one feature: a built-in feature's key, and props that are an object when it gives any.
 *
 * @param feature - The feature, as the config gives it.
 * @param path - Where the list sits, for error messages.
 * @returns Its key, its props, and its place for the messages of its options.
 * @throws When the key is not a built-in feature's, or its props are not an object.
 */
export const validateFeature = (
  feature: unknown,
  path: string
): {
  key: RichTextFeatureKey
  props: Record<string, unknown>
  where: string
} => {
  if (
    !isPlainObject(feature) ||
    !FEATURE_KEYS.includes(feature.key as RichTextFeatureKey)
  ) {
    throw buildConfigError(
      `${path}: "features" must hold the plugin's features, such as BoldFeature(); their keys are ${FEATURE_KEYS.join(", ")}`
    )
  }

  const key = feature.key as RichTextFeatureKey
  const where = `${path}: the "${key}" feature`
  const props = feature.props ?? {}

  if (!isPlainObject(props)) {
    throw buildConfigError(`${where}: its props must be an object`)
  }

  return { key, props, where }
}
