import type { EditorFeature } from "../types/editor-feature"
import { FullScreenButton } from "./full-screen-button"

/**
 * The full-screen button, in every view and in a disabled field, which can be read at full size. The
 * layer it opens, with Escape and the Tab loop, stays in the editor's core, as it lays the whole
 * wrapper over the Admin.
 */
export const FULL_SCREEN_EDITOR_FEATURE: EditorFeature<"fullScreen"> = {
  key: "fullScreen",
  items: [
    {
      key: "fullScreen",
      placement: "toolbar",
      views: ["richText", "markdown"],
      readOnly: true,
      Component: FullScreenButton,
    },
  ],
}
