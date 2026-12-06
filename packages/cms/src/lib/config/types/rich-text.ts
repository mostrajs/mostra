import type {
  ResolvedRichTextFeature,
  RichTextFeature,
} from "../../../shared/rich-text/types/feature"
import type { ConfigValue } from "./config-value"

/** What every `richtext` field allows unless it sets its own. */
export type RichTextConfig = {
  /**
   * The features, written with the plugin's factories: a list, or a function, run once at start, of
   * `defaultFeatures`, the built-in ones - every feature but the horizontal rule and the Markdown view,
   * headings `h2` to `h4`, links by the default link policy - which a field without `features` takes
   * when this is left out. A link policy for every
   * rich text field goes here, in `LinkFeature({ linkPolicy })`.
   */
  features?: ConfigValue<
    RichTextFeature[],
    { defaultFeatures: readonly ResolvedRichTextFeature[] }
  >
}
