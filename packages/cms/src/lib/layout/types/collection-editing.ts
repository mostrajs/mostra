import type { EditMode } from "../../config/types/edit-mode"

/** How a collection is edited, which decides how each of its sections is. */
export type CollectionEditing = {
  /** The collection's edit mode, its default filled in. */
  edit: EditMode
  singleton: boolean
}
