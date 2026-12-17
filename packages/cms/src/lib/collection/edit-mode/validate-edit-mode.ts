import { buildConfigError } from "../../config/build-config-error"
import type { CollectionConfig } from "../../config/types/collection"
import type { EditMode } from "../../config/types/edit-mode"
import { validateAllowedValue } from "../../config/validate-allowed-value"
import { EDIT_MODES } from "../constants/edit-mode"

/**
 * Checks how a collection's document is edited and returns the mode. `admin.edit` is `"page"` or `"drawer"`,
 * `"page"` by default for a list and `"drawer"` for a singleton. A singleton takes no `admin.table`, as it
 * has no table. A drawer, saved live with no status, publish or blocks, takes no drafts, and no areas of a
 * list. A singleton's section with areas opens on a page whatever the mode.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @returns The edit mode, its default filled in.
 * @throws When a singleton names a table, or the mode is unknown or does not fit the collection.
 */
export const validateEditMode = (
  config: CollectionConfig,
  path: string
): EditMode => {
  const admin = config.admin ?? {}

  if (config.singleton && admin.table !== undefined) {
    throw buildConfigError(
      `${path}: a singleton takes no admin "table", as it has no table`
    )
  }

  validateAllowedValue(admin.edit, EDIT_MODES, `${path}: admin "edit"`)

  const edit = admin.edit ?? (config.singleton ? "drawer" : "page")

  if (edit !== "drawer") {
    return edit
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

  return edit
}
