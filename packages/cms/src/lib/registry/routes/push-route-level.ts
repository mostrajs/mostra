import type { RouteWalk } from "../types/route-walk"
import type { Route } from "../../config"
import { validateRoute } from "./validate-route"
import { validateRouteList } from "./validate-route-list"

/**
 * Checks one level of the routes' tree and walks down it.
 *
 * @param routes - The level's routes, as the config gave them.
 * @param parent - The slug of the route whose page the level sits under; none at the top level.
 * @param walk - The collections and the routes placed so far, which this level adds to.
 * @throws At the first route that does not fit.
 */
export const pushRouteLevel = (
  routes: unknown,
  parent: string | undefined,
  walk: RouteWalk
): void => {
  const where = parent
    ? `admin "routes" route "${parent}" children`
    : 'admin "routes"'

  validateRouteList(routes, where)

  for (const route of routes as Route[]) {
    const placedRoute = {
      route,
      parent,
      entries: validateRoute(route, where, walk),
    }

    walk.placedRoutes.push(placedRoute)
    walk.bySlug[route.slug] = placedRoute

    if (route.children !== undefined) {
      pushRouteLevel(route.children, route.slug, walk)
    }
  }
}
