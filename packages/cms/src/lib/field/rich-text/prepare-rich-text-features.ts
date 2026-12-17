import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../shared/rich-text/types/feature"
import { prepareConfigValue } from "../../config/prepare-config-value"
import type { ConfigValue } from "../../config/types/config-value"
import { prepareRichTextFeatureList } from "./prepare-rich-text-feature-list"

/**
 * Resolves the `features` of the config's `richText` or of a `richtext` field: a list, or a function of
 * the params, run once, each feature resolved; the fallback when left out. The function gets a copy of
 * the params, so it cannot change them.
 *
 * @param features - The `features`, or nothing to take the fallback.
 * @param params - What a `features` function gets: `defaultFeatures`, and at a field `rootFeatures`.
 * @param fallback - The features when it is left out.
 * @param path - Where the `features` sit, for error messages.
 * @returns The features, resolved.
 * @throws When a function throws or returns anything but a list, or a feature cannot be used.
 */
export const prepareRichTextFeatures = <
  TParams extends Record<string, readonly ResolvedRichTextFeature[]>,
>(
  features: ConfigValue<RichTextFeature[], TParams> | undefined,
  params: TParams,
  fallback: readonly ResolvedRichTextFeature[],
  path: string
): readonly ResolvedRichTextFeature[] => {
  if (features === undefined) {
    return fallback
  }

  const list: unknown = prepareConfigValue(
    features,
    structuredClone(params),
    `${path}: the "features" function`
  )

  return prepareRichTextFeatureList(list, path)
}
