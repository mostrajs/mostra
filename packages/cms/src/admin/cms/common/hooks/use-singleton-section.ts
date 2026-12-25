import { useMemo } from "react"
import type { EditMode } from "../../../../lib/config/admin-shared"
import { useRoute } from "../../../hooks/use-route"

type SingletonSectionInput = {
  /** The slug of the route that shows the singleton. */
  route: string
  /** The singleton's slug, or `undefined` when the address names none. */
  singleton: string | undefined
  /** The section's key. */
  section: string
  /** How the section is edited. */
  edit: EditMode
}

/**
 * Finds a singleton a route shows, and the section of it that is edited alone, in a drawer or on a page of
 * its own. A section that shares the singleton's page is not found.
 *
 * @param input - The route, the singleton, the section and how it is edited.
 * @returns The singleton and the section, each `undefined` until it is found, and whether the route was read
 * without finding the section. Also the section's key as a list, the same array across renders, as a form
 * builds its schema and defaults from it.
 * @throws The route's error, for the dashboard's error boundary.
 */
export const useSingletonSection = ({
  route,
  singleton,
  section: key,
  edit,
}: SingletonSectionInput) => {
  const { data, isSuccess, isError, error } = useRoute(route)
  const sectionKeys = useMemo(() => [key], [key])

  if (isError) {
    throw error
  }

  const collection = data?.collections.find(
    (candidate) => candidate.slug === singleton && candidate.singleton
  )
  const section = collection?.admin.sections.find(
    (candidate) =>
      candidate.key === key && candidate.edit === edit && !candidate.sharesPage
  )

  return { collection, section, sectionKeys, isMissing: isSuccess && !section }
}
