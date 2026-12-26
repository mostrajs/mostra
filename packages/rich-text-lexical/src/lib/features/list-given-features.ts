import type {
  LexicalEditorOptions,
  RichTextFeaturesParams,
} from "../types/lexical-editor-options"

/**
 * Lists the features the options give: the list as it is, or what the function returns. The function gets a copy
 * of the params, so it cannot change them. The result is not checked.
 *
 * @param features - The `features` of the options.
 * @param params - What the function gets.
 * @returns The value given, which may be no list.
 * @throws When the function throws.
 */
export const listGivenFeatures = (
  features: NonNullable<LexicalEditorOptions["features"]>,
  params: RichTextFeaturesParams
): unknown => {
  if (typeof features !== "function") {
    return features
  }

  try {
    return features(structuredClone(params))
  } catch (error) {
    throw new Error(
      `the "features" function threw: ${(error as Error)?.message ?? String(error)}`
    )
  }
}
