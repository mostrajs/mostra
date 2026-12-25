import type { EditorFeature } from "../types/editor-feature"
import { DragHandle } from "./drag-handle"

/** The handle that drags a top-level block, with room for it on the editable area's left. */
export const DRAG_HANDLE_EDITOR_FEATURE: EditorFeature<"dragHandle"> = {
  key: "dragHandle",
  plugins: [DragHandle],
  editableClassName: "pl-8",
}
