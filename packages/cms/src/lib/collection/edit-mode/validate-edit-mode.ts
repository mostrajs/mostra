import { buildConfigError } from "../../config/build-config-error"
import type { CollectionConfig } from "../../config/types/collection"
import type { EditMode } from "../../config/types/edit-mode"
import { validateAllowedValue } from "../../config/validate-allowed-value"
import { EDIT_MODES } from "../constants/edit-mode"

/**
 * Checks how a collection's document is edited: on a `"page"` or in a `"drawer"`. A singleton takes no
 * `admin.table`, as it has no table. A drawer, saved live with no status, publish or blocks, takes no drafts,
 * and no areas of a list. A singleton's section with areas opens on a page whatever the mode.
 *
 * @param config - The collection's config.
 * @param edit - The edit mode, its default filled in.
 * @param path - Where the config sits, for error messages.
 * @throws When a singleton names a table, or the mode is unknown or does not fit the collection.
 */
export const validateEditMode = (
  config: CollectionConfig,
  edit: EditMode,
  path: string
): void => {
  if (config.singleton && config.admin?.table !== undefined) {
    throw buildConfigError(
      `${path}: a singleton takes no admin "table", as it has no table`
    )
  }

  validateAllowedValue(edit, EDIT_MODES, `${path}: admin "edit"`)

  if (edit !== "drawer") {
    return
  }

  if (config.drafts === true) {
    throw buildConfigError(
      `${path}: admin "edit" "drawer" takes no "drafts: true", as a drawer shows no status and cannot publish`
    )
  }

  if (!config.singleton && Object.keys(config.areas ?? {}).length) {
    throw buildConfigError(
      `${path}: admin "edit" "drawer" cannot have areas, as a drawer has no blocks`
    )
  }
}
