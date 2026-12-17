import type { Route, RouteEntryConfig } from "../../config/types/route"
import type { RouteWalk } from "../types/route-walk"
import { buildConfigError } from "../../config/build-config-error"
import { validateContentTypeSlug } from "../slug/validate-content-type-slug"
import { listRouteEntries } from "./utils/list-route-entries"

/**
 * Checks one route: a snake_case slug no other route has, and collections that are registered and on
 * no other route, as a collection's documents have one address.
 *
 * @param route - The route, as the config gave it.
 * @param where - The route's level, for error messages.
 * @param walk - The collections and the routes placed so far.
 * @returns The route's entries.
 * @throws At the first part of the route that does not fit.
 */
export const validateRoute = (
  route: Route,
  where: string,
  { collections, placed, bySlug }: RouteWalk
): RouteEntryConfig[] => {
  const slug = (route as Partial<Route> | null)?.slug

  // A JS config can give anything here, which the types do not allow.
  if (typeof slug !== "string") {
    throw buildConfigError(`${where}: a route needs a "slug" of text`)
  }

  validateContentTypeSlug(slug, bySlug, `${where}: route "${slug}"`)

  const entries = listRouteEntries(route, `${where}: route "${slug}"`)
  const taken = placed.flatMap((entry) =>
    entry.entries.map(({ collection }) => collection)
  )

  entries.forEach(({ collection: name }, index) => {
    const collection = typeof name === "string" ? collections[name] : undefined

    if (!collection) {
      throw buildConfigError(
        `${where}: route "${slug}" "collection" "${String(name)}" is not a collection`
      )
    }

    const onRoute = entries
      .slice(0, index)
      .some((entry) => entry.collection === collection.slug)

    if (onRoute || taken.includes(collection.slug)) {
      throw buildConfigError(
        `${where}: "${collection.slug}" is on two routes; its documents have one address`
      )
    }
  })

  return entries
}
