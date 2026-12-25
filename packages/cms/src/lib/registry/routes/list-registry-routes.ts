import type { PlacedRoute, RegistryRoute } from "../admin-shared/types/route"
import type { EntryTableContext } from "./prepare-entry-table"
import { prepareRouteLabel } from "./prepare-route-label"
import { prepareConfigText } from "../../config"
import { prepareRouteEntries } from "./prepare-route-entries"

/**
 * Lists the routes of the tree, each with its label, its collections resolved, its parent's slug and
 * its children's slugs.
 *
 * @param placedRoutes - The routes, in the tree's order.
 * @param context - The collections, their configs and the namespace.
 * @returns The routes, in the same order.
 * @throws At the first route whose label or entries do not fit.
 */
export const listRegistryRoutes = (
  placedRoutes: PlacedRoute[],
  context: EntryTableContext
): RegistryRoute[] =>
  placedRoutes.map((placedRoute) => ({
    slug: placedRoute.route.slug,
    label: prepareRouteLabel(
      placedRoute,
      context.collections,
      context.translationNs
    ),
    ...(placedRoute.route.description !== undefined && {
      description: prepareConfigText(
        placedRoute.route.description,
        context.translationNs,
        `admin "routes" route "${placedRoute.route.slug}" description`
      ),
    }),
    collections: prepareRouteEntries(placedRoute, context),
    parent: placedRoute.parent,
    children: placedRoutes
      .filter((child) => child.parent === placedRoute.route.slug)
      .map((child) => child.route.slug),
  }))
