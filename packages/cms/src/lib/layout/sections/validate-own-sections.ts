import { type LayoutSectionConfig, buildConfigError } from "../../config"

/**
 * Checks a collection's `admin.sections`: a list of one section at least, none of which names a `type`
 * or a `collection`, as a section lays out its own collection's fields alone: another collection's
 * table stands on a route, `admin.routes`.
 *
 * @param sections - The collection's `admin.sections`.
 * @param path - Where the config sits, for error messages.
 * @throws When the collection has no sections, or at the first section that names a `type` or a
 * `collection`.
 */
export const validateOwnSections = (
  sections: LayoutSectionConfig[],
  path: string
): void => {
  // A JS config can leave `admin` or its sections out, which the types do not allow.
  if (!Array.isArray(sections) || !sections.length) {
    throw buildConfigError(
      `${path}: admin needs "sections", at least one, that hold every field and area`
    )
  }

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
