import type { Route, RouteEntryConfig } from "../../../config/types/route"
import { buildConfigError } from "../../../config/build-config-error"

/**
 * Lists the collections a route's page shows, each entry as an object.
 *
 * @param route - The route, as the config gave it.
 * @param where - The route's place, for error messages.
 * @returns The entries, in order.
 * @throws When the route gives no list, or an empty one.
 */
export const listRouteEntries = (
  route: Route,
  where: string
): RouteEntryConfig[] => {
  const { collections } = route as { collections?: unknown }

  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(collections) || !collections.length) {
    throw buildConfigError(
      `${where} "collections" must be a list of one collection at least`
    )
  }

  return collections.map((entry: unknown) =>
    typeof entry === "string"
      ? { collection: entry }
      : ((entry ?? {}) as RouteEntryConfig)
  )
}
