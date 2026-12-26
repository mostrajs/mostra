import type { RichTextFeatureOf } from "../types/feature"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * The drag handle beside each top-level block, which moves it above or below another. It works in the
 * editor only, so a document holds nothing of it.
 *
 * @returns The feature.
 */
export const DragHandleFeature = (): RichTextFeatureOf<"dragHandle"> => ({
  key: "dragHandle",
  props: {},
})

/** What the check of a document and the editor read for `dragHandle`: no node and no format. */
export const DRAG_HANDLE_FEATURE_DEFINITION: RichTextFeatureDefinition<"dragHandle"> =
  {
    key: "dragHandle",
    nodeTypes: [],
  }
