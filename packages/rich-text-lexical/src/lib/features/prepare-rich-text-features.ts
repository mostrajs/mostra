import type { ResolvedRichTextFeature } from "../../shared/types/feature"
import type {
  LexicalEditorOptions,
  RichTextFeaturesParams,
} from "../types/lexical-editor-options"
import { listGivenFeatures } from "./list-given-features"
import { prepareRichTextFeatureList } from "./prepare-rich-text-feature-list"

/**
 * Resolves the `features` of the options: a list, or a function of the params, with each feature resolved.
 *
 * @param features - The `features`, or nothing to take `rootFeatures`.
 * @param params - What a function of `features` gets.
 * @returns The features, resolved.
 * @throws When a function throws or returns anything but a list, or a feature cannot be used.
 */
export const prepareRichTextFeatures = (
  features: LexicalEditorOptions["features"],
  params: RichTextFeaturesParams
): readonly ResolvedRichTextFeature[] => {
  if (features === undefined) {
    return params.rootFeatures
  }

  const givenFeatures = listGivenFeatures(features, params)

  return prepareRichTextFeatureList(givenFeatures)
}
