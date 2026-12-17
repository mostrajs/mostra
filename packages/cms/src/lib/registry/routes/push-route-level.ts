import type { RouteWalk } from "../types/route-walk"
import { buildConfigError } from "../../config/build-config-error"
import type { Route } from "../../config/types/route"
import { validateRoute } from "./validate-route"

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

  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(routes)) {
    throw buildConfigError(`${where} must be a list of routes`)
  }

  for (const route of routes as Route[]) {
    const entry = {
      route,
      parent,
      entries: validateRoute(route, where, walk),
    }

    walk.placed.push(entry)
    walk.bySlug[route.slug] = entry

    if (route.children !== undefined) {
      pushRouteLevel(route.children, route.slug, walk)
    }
  }
}
