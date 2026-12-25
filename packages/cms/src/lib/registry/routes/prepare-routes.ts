import {
  formatContentTypePath,
  prepareConfigValue,
  type Route,
  type Config,
} from "../../config"
import {
  prepareCollectionActions,
  type PreparedCollection,
  type RegistryCollection,
} from "../../collection"
import type { RegistryRoute } from "../admin-shared/types/route"
import { preparePlacedRoutes } from "./prepare-placed-routes"
import { validateRouteReach } from "./validate-route-reach"
import { listRegistryRoutes } from "./list-registry-routes"

/**
 * Places every collection in the Admin's routes: the config's `admin.routes`, or a function of the
 * default run once, or the default - every collection a top-level route of its own slug, in config
 * order. Each route gets its label and its collections resolved, a list's table among them; each
 * collection, which stands on exactly one route, that route's slug; and the header buttons of a list a
 * route shows alone follow the route's children.
 *
 * @param config - The project's config, with its routes and its collections' configs.
 * @param collections - Every collection, by slug in the config's order.
 * @param translationNs - The config's `admin.translationNs`, which the tables' texts' `t` takes.
 * @returns The collections, each with its route and its header's actions, and the routes
 * in the tree's order.
 * @throws At the first route or collection the routes do not fit.
 */
export const prepareRoutes = (
  config: Config,
  collections: Record<string, PreparedCollection>,
  translationNs: string | undefined
): {
  collections: Record<string, RegistryCollection>
  routes: RegistryRoute[]
} => {
  const orderedCollections = Object.values(collections)
  const defaultRoutes: Route[] = orderedCollections.map(({ slug }) => ({
    slug,
    collections: [slug],
  }))
  // The function gets a copy, so it cannot change the defaults; its result is checked below.
  const placedRoutes = preparePlacedRoutes(
    prepareConfigValue(
      config.admin?.routes ?? defaultRoutes,
      {
        defaultRoutes: defaultRoutes.map((route) => ({
          ...route,
          collections: [...route.collections],
        })),
      },
      'admin: the "routes" function'
    ),
    collections
  )
  const context = { collections, configs: config.collections, translationNs }

  validateRouteReach(collections, placedRoutes)

  const routes = listRegistryRoutes(placedRoutes, context)
  const targets = {
    collections: routes.flatMap((route) =>
      route.collections.map(({ collection }) => collection)
    ),
    routes: routes.map(({ slug }) => slug),
  }

  return {
    routes,
    collections: Object.fromEntries(
      orderedCollections.map((collection) => {
        // validateRouteReach has put every collection on a route.
        const route = routes.find((candidate) =>
          candidate.collections.some(
            (entry) => entry.collection === collection.slug
          )
        )!
        // A route's children are its table's buttons when the route shows that list alone.
        const children = route.collections.length === 1 ? route.children : []

        return [
          collection.slug,
          {
            ...collection,
            admin: {
              ...collection.admin,
              route: route.slug,
              actions: prepareCollectionActions(
                config.collections.find(
                  ({ slug }) => slug === collection.slug
                )!,
                children,
                targets,
                translationNs,
                formatContentTypePath("collection", collection.slug)
              ),
            },
          },
        ]
      })
    ),
  }
}
