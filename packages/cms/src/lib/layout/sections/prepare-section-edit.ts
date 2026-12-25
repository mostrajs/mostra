import { EditMode, type LayoutSectionConfig } from "../../config"
import type { CollectionEditing } from "../types/collection-editing"
import type { RegistryLayoutSection } from "../admin-shared/types/layout-section"

/**
 * Works out how one section of a form is edited. A singleton's section takes its own `edit`, and without
 * one the singleton's: the page it shares with the others, or a drawer. A section with areas has a page of
 * its own in place of the drawer, as a drawer has no blocks.
 *
 * @param section - The section's `edit` and areas, as the config gives them.
 * @param editing - The collection's edit mode, its default filled in, and whether it is a singleton.
 * @returns The section's mode, and whether it shares the singleton's page.
 */
export const prepareSectionEdit = (
  section: Pick<LayoutSectionConfig, "edit" | "areas">,
  editing: CollectionEditing
): Pick<RegistryLayoutSection, "edit" | "sharesPage"> => {
  if (!editing.singleton) {
    return { edit: editing.edit, sharesPage: false }
  }

  if (section.edit) {
    return { edit: section.edit as EditMode, sharesPage: false }
  }

  if (editing.edit === EditMode.PAGE) {
    return { edit: EditMode.PAGE, sharesPage: true }
  }

  const edit = section.areas?.length ? EditMode.PAGE : EditMode.DRAWER

  return { edit, sharesPage: false }
}
