import { type Route, type RouteEntryConfig } from "../../config"
import { validateRouteEntryList } from "./validate-route-entry-list"

/**
 * Returns each collection a route's page shows as an object, a slug as its collection, once
 * `validateRouteEntryList` has checked the list.
 *
 * @param route - The route, as the config gave it.
 * @param where - The route's place, for error messages.
 * @returns The entries, in order.
 * @throws When the route gives no list, or an empty one.
 */
export const normalizeRouteEntries = (
  route: Route,
  where: string
): RouteEntryConfig[] => {
  const { collections } = route as { collections?: unknown }

  validateRouteEntryList(collections, where)

  return collections.map((entry: unknown) =>
    typeof entry === "string"
      ? { collection: entry }
      : ((entry ?? {}) as RouteEntryConfig)
  )
}
