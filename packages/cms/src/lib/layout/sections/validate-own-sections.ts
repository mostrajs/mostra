import type { LayoutSectionConfig } from "../../config/types/layout"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Refuses a section that names a `type` or a `collection`, as a section lays out its own collection's
 * fields alone: another collection's table stands on a route, `admin.routes`.
 *
 * @param sections - The collection's `admin.sections`.
 * @param path - Where the config sits, for error messages.
 * @throws At the first section that names one.
 */
export const validateOwnSections = (
  sections: LayoutSectionConfig[],
  path: string
): void => {
  sections.forEach((section, index) => {
    // A JS config, or one written before routes took tables, can give these; the types do not allow it.
    const { type, collection } = (section ?? {}) as Record<string, unknown>

    if (type !== undefined || collection !== undefined) {
      throw buildConfigError(
        `${path}: admin section [${index}] lays out its own fields alone: show another collection's table on a route, in admin "routes"`
      )
    }
  })
}
