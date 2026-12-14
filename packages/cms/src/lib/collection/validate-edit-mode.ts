import { buildConfigError } from "../config/build-config-error"
import type { CollectionConfig } from "../config/types/collection"
import { EDIT_MODES } from "./constants/table"

/**
 * Checks how a collection's document is edited and returns the mode: `admin.edit` is `"page"` or
 * `"drawer"`, `"page"` by default for a list and `"drawer"` for a singleton. A singleton takes no
 * `admin.table`, as it has no table. A drawer, saved live with no status, publish or blocks, takes no
 * drafts and no areas.
 *
 * @param config - The collection's config.
 * @param path - Where the config sits, for error messages.
 * @returns The edit mode, its default filled in.
 * @throws When a singleton names a table, or the mode is unknown or does not fit the collection.
 */
export const validateEditMode = (
  config: CollectionConfig,
  path: string
): "page" | "drawer" => {
  const admin = config.admin ?? {}

  if (config.singleton && admin.table !== undefined) {
    throw buildConfigError(
      `${path}: a singleton takes no admin "table", as it has no table`
    )
  }

  if (admin.edit !== undefined && !EDIT_MODES.includes(admin.edit)) {
    throw buildConfigError(
      `${path}: admin "edit" needs ${EDIT_MODES.map((mode) => `"${mode}"`).join(" or ")}`
    )
  }

  const edit = admin.edit ?? (config.singleton ? "drawer" : "page")

  if (edit !== "drawer") {
    return edit
  }

  if (config.drafts === true) {
    throw buildConfigError(
      `${path}: admin "edit" "drawer" takes no "drafts: true", as a drawer shows no status and cannot publish`
    )
  }

  if (Object.keys(config.areas ?? {}).length) {
    throw buildConfigError(
      config.singleton
        ? `${path}: a singleton with areas needs admin "edit" "page", as a drawer has no blocks`
        : `${path}: admin "edit" "drawer" cannot have areas, as a drawer has no blocks`
    )
  }

  return edit
}
