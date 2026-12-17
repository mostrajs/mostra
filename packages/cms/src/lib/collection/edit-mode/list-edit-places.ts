import { listValidationScopes } from "../../layout/validation-scope/list-validation-scopes"
import type { RegistryLayoutSection } from "../../layout/types/layout-section"

/**
 * Lists the places a singleton's sections are edited in, each by the fields and areas its form sends
 * together. The sections that share the singleton's page are one place. Each section with a drawer or a page
 * of its own is another.
 *
 * @param sections - The singleton's sections, checked.
 * @returns Per place, the names of its fields and areas.
 */
export const listEditPlaces = (
  sections: Pick<RegistryLayoutSection, "fields" | "areas" | "sharesPage">[]
): string[][] => {
  const shared = sections.filter(({ sharesPage }) => sharesPage)
  const alone = sections.filter(({ sharesPage }) => !sharesPage)
  const forms = [
    ...(shared.length ? [shared] : []),
    ...alone.map((section) => [section]),
  ]

  // A form sends every part of its sections, so its names are those of one scope over them all.
  return forms.flatMap((form) =>
    listValidationScopes(form, "document").map(({ names }) => names)
  )
}
