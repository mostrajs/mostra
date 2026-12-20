import type { LayoutSectionConfig } from "../../config"
import type { CollectionEditing } from "../types/collection-editing"
import type { RegistryLayoutSection } from "../admin-shared/types/layout-section"

/**
 * Works out how one section of a form is edited. A singleton's section takes its own `edit`, and without
 * one the singleton's: the page it shares with the others, or a drawer. A section with areas has a page of
 * its own in place of the drawer, as a drawer has no blocks.
 *
 * @param section - The section's `edit` and areas, as the config gives them.
 * @param collection - The collection's edit mode, its default filled in, and whether it is a singleton.
 * @returns The section's mode, and whether it shares the singleton's page.
 */
export const prepareSectionEdit = (
  section: Pick<LayoutSectionConfig, "edit" | "areas">,
  collection: CollectionEditing
): Pick<RegistryLayoutSection, "edit" | "sharesPage"> => {
  if (!collection.singleton) {
    return { edit: collection.edit, sharesPage: false }
  }

  if (section.edit) {
    return { edit: section.edit, sharesPage: false }
  }

  if (collection.edit === "page") {
    return { edit: "page", sharesPage: true }
  }

  return { edit: section.areas?.length ? "page" : "drawer", sharesPage: false }
}
