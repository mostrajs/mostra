import { SINGLETON_ID } from "../../../../admin-extensions/constants/singleton-id"
import { buildPath } from "../../common/utils/build-path"
import type { SectionCard } from "../../page-sections/utils/list-section-cards"

/**
 * Builds the path a section's card opens. It is the section's drawer over the route's page, the singleton's
 * page for a section that shares it, or the section's own page.
 *
 * @param route - The slug of the route whose page shows the card.
 * @param singleton - The singleton's slug.
 * @param section - The section's key and how it is edited.
 * @returns The Admin path.
 */
export const buildSectionEditPath = (
  route: string,
  singleton: string,
  section: Pick<SectionCard, "key" | "edit" | "sharesPage">
): string => {
  if (section.edit === "drawer") {
    return buildPath(route, "sections", singleton, section.key, "edit")
  }

  return section.sharesPage
    ? buildPath(route, singleton, SINGLETON_ID)
    : buildPath(route, singleton, SINGLETON_ID, section.key)
}
