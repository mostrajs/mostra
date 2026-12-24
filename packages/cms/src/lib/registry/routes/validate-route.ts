import {
  type Route,
  type RouteEntryConfig,
  buildConfigError,
} from "../../config"
import type { RouteWalk } from "../types/route-walk"
import { validateContentTypeSlug } from "../slug/validate-content-type-slug"
import { normalizeRouteEntries } from "./normalize-route-entries"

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
  { collections, placedRoutes, bySlug }: RouteWalk
): RouteEntryConfig[] => {
  const slug = (route as Partial<Route> | null)?.slug

  // A JS config can give anything here, which the types do not allow.
  if (typeof slug !== "string") {
    throw buildConfigError(`${where}: a route needs a "slug" of text`)
  }

  validateContentTypeSlug(slug, bySlug, `${where}: route "${slug}"`)

  const entries = normalizeRouteEntries(route, `${where}: route "${slug}"`)
  const routedSlugs = placedRoutes.flatMap((placedRoute) =>
    placedRoute.entries.map(({ collection }) => collection)
  )

  entries.forEach(({ collection: collectionSlug }, index) => {
    const collection =
      typeof collectionSlug === "string"
        ? collections[collectionSlug]
        : undefined

    if (!collection) {
      throw buildConfigError(
        `${where}: route "${slug}" "collection" "${String(collectionSlug)}" is not a collection`
      )
    }

    const isRepeatedOnRoute = entries
      .slice(0, index)
      .some((entry) => entry.collection === collection.slug)

    if (isRepeatedOnRoute || routedSlugs.includes(collection.slug)) {
      throw buildConfigError(
        `${where}: "${collection.slug}" is on two routes; its documents have one address`
      )
    }
  })

  return entries
}
