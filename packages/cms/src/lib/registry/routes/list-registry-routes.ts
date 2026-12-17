import type { PlacedRoute, RegistryRoute } from "../types/route"
import type { EntryTableContext } from "./prepare-entry-table"
import { prepareRouteLabel } from "./prepare-route-label"
import { prepareConfigText } from "../../config/prepare-config-text"
import { prepareRouteEntries } from "./prepare-route-entries"

/**
 * Lists the routes of the tree, each with its label, its collections resolved, its parent's slug and
 * its children's slugs.
 *
 * @param placed - The routes, in the tree's order.
 * @param context - The collections, their configs and the namespace.
 * @returns The routes, in the same order.
 * @throws At the first route whose label or entries do not fit.
 */
export const listRegistryRoutes = (
  placed: PlacedRoute[],
  context: EntryTableContext
): RegistryRoute[] =>
  placed.map((entry) => ({
    slug: entry.route.slug,
    label: prepareRouteLabel(entry, context.collections, context.translationNs),
    ...(entry.route.description !== undefined && {
      description: prepareConfigText(
        entry.route.description,
        context.translationNs,
        `admin "routes" route "${entry.route.slug}" description`
      ),
    }),
    collections: prepareRouteEntries(entry, context),
    parent: entry.parent,
    children: placed
      .filter((child) => child.parent === entry.route.slug)
      .map((child) => child.route.slug),
  }))
