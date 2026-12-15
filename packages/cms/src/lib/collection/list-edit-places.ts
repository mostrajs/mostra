import { listValidationScopes } from "../layout/list-validation-scopes"
import type { RegistryLayoutSection } from "../layout/types/layout-section"
import type { PreparedCollection } from "./types/collection"

/**
 * Lists the places a singleton's sections are edited in, each by the fields and areas its form sends
 * together: a place per section in drawers, and one for all of them on the singleton's page.
 *
 * @param sections - The singleton's sections, checked.
 * @param edit - The singleton's `admin.edit`, its default filled in.
 * @returns Per place, the names of its fields and areas.
 */
export const listEditPlaces = (
  sections: Pick<RegistryLayoutSection, "fields" | "areas">[],
  edit: PreparedCollection["admin"]["edit"]
): string[][] => {
  const forms =
    edit === "page" ? [sections] : sections.map((section) => [section])

  // A form sends every part of its sections, so its names are those of one scope over them all.
  return forms.flatMap((form) =>
    listValidationScopes(form, "document").map(({ names }) => names)
  )
}
