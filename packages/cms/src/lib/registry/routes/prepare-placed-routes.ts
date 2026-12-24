import type { PreparedCollection } from "../../collection"
import { PlacedRoute } from "../admin-shared/types/route"
import type { RouteWalk } from "../types/route-walk"
import { pushRouteLevel } from "./push-route-level"

/**
 * Checks the routes' tree and lists its routes, each with the route it sits under and the collections
 * its page shows: every route has a snake_case slug once in the tree and a list of registered
 * collections that no other route shows.
 *
 * @param routes - The routes, as the config or its function gave them.
 * @param collections - Every collection, by slug.
 * @returns The routes, in the tree's order, parents before their children.
 * @throws At the first route that does not fit.
 */
export const preparePlacedRoutes = (
  routes: unknown,
  collections: Record<string, PreparedCollection>
): PlacedRoute[] => {
  const walk: RouteWalk = { collections, placedRoutes: [], bySlug: {} }

  pushRouteLevel(routes, undefined, walk)

  return walk.placedRoutes
}
