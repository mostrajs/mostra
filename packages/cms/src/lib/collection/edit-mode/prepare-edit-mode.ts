import type { CollectionConfig } from "../../config/types/collection"
import type { EditMode } from "../../config/types/edit-mode"
import { validateEditMode } from "./validate-edit-mode"

/**
 * Prepares how a collection's document is edited: `admin.edit`, by default `"page"` for a list and
 * `"drawer"` for a singleton.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @returns The edit mode, its default filled in.
 * @throws When the mode does not fit the collection, as `validateEditMode` checks it.
 */
export const prepareEditMode = (
  config: CollectionConfig,
  path: string
): EditMode => {
  // A default of the pattern stands in for a missing mode alone, so a `null` of a JS config is refused.
  const { edit = config.singleton ? "drawer" : "page" } = config.admin ?? {}

  validateEditMode(config, edit, path)

  return edit
}
