import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * The full-screen button, which lays the editor over the whole Admin, in a disabled field too. It works
 * in the editor only, so a document holds nothing of it.
 *
 * @returns The feature.
 */
export const FullScreenFeature = (): RichTextFeatureOf<"fullScreen"> => ({
  key: "fullScreen",
  props: {},
})

/** What the check of a document and the editor read for `fullScreen`: no node and no format. */
export const FULL_SCREEN_FEATURE_DEFINITION: RichTextFeatureDefinition<"fullScreen"> =
  {
    key: "fullScreen",
    nodeTypes: [],
  }
