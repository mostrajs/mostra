import { SINGLETON_ID } from "../../../../admin-extensions/constants/singleton-id"
import type { ClientCollection } from "../../../../lib/collection/types/collection"
import { buildPath } from "../../common/utils/build-path"

/**
 * Builds the path a section's card opens, as the singleton's `admin.edit` says: the section's drawer over
 * the route's page, or the singleton's page, which edits every section.
 *
 * @param route - The slug of the route whose page shows the card.
 * @param singleton - The singleton.
 * @param section - The section's key.
 * @returns The Admin path.
 */
export const buildSectionEditPath = (
  route: string,
  singleton: Pick<ClientCollection, "slug" | "admin">,
  section: string
): string =>
  singleton.admin.edit === "page"
    ? buildPath(route, singleton.slug, SINGLETON_ID)
    : buildPath(route, "sections", singleton.slug, section, "edit")
