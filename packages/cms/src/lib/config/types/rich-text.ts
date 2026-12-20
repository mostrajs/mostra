import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../shared/rich-text/types/feature"
import type { ConfigValue } from "../admin-shared/types/config-value"

/** What every `richtext` field allows unless it sets its own. */
export type RichTextConfig = {
  /**
   * The features, written with the plugin's factories: a list, or a function of `defaultFeatures`, run once
   * when the CMS is first used. `defaultFeatures` are the built-in ones: every feature but the horizontal
   * rule and the Markdown view. Their headings are `h2` to `h4`, and their links follow the default link
   * policy. A field without `features` takes them when this is left out. A link policy for every rich text
   * field goes here, in `LinkFeature({ linkPolicy })`.
   */
  features?: ConfigValue<
    RichTextFeature[],
    { defaultFeatures: readonly ResolvedRichTextFeature[] }
  >
}
