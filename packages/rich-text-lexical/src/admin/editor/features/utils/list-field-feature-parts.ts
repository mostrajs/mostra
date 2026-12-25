import type {
  ResolvedRichTextFeatureProps,
  RichTextFeatureKey,
} from "../../../../../../../../shared/rich-text/types/feature"
import type { RichTextSettings } from "../../../../../../../../shared/rich-text/types/settings"
import { findFeature } from "../../../../../../../../shared/rich-text/utils/find-feature"
import { EDITOR_FEATURES } from "../editor-features"
import type {
  EditorFeature,
  EditorFeatureContext,
} from "../types/editor-feature"

/**
 * Lists one part of a feature's entry with the feature's options.
 *
 * @param feature - The feature's entry.
 * @param context - The feature's options and the field's features.
 * @returns What the entry brings of the part, or nothing.
 */
type ListFeaturePart<TPart> = <TKey extends RichTextFeatureKey>(
  feature: EditorFeature<TKey>,
  context: EditorFeatureContext<TKey>
) => readonly TPart[] | undefined

/**
 * Lists what the field's features bring of one part, in the registry's order whatever the field's
 * order, each read with the field's options of the feature. A part every registered feature brings,
 * whatever the field allows, is read from `EDITOR_FEATURES` directly.
 *
 * @param settings - The field's features.
 * @param listPart - Lists the part one feature's entry brings.
 * @returns What the features bring, joined.
 */
export const listFieldFeatureParts = <TPart>(
  settings: RichTextSettings,
  listPart: ListFeaturePart<TPart>
): TPart[] => {
  /**
   * Lists the part of one feature, its key and options typed together.
   *
   * @param key - The feature's key.
   * @param props - The field's options of the feature.
   * @returns What it brings.
   */
  const listFeaturePart = <TKey extends RichTextFeatureKey>(
    key: TKey,
    props: ResolvedRichTextFeatureProps[TKey]
  ): readonly TPart[] =>
    listPart(EDITOR_FEATURES[key], { props, settings }) ?? []

  return (Object.keys(EDITOR_FEATURES) as RichTextFeatureKey[]).flatMap(
    (key) => {
      const fieldFeature = findFeature(settings.features, key)

      return fieldFeature
        ? listFeaturePart(fieldFeature.key, fieldFeature.props)
        : []
    }
  )
}
