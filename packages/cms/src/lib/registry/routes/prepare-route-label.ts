import type { PlacedRoute } from "../admin-shared/types/route"
import type { PreparedCollection } from "../../collection"
import { type ClientText, prepareConfigText } from "../../config"
import { validateRouteLabel } from "./validate-route-label"

/**
 * Names a route's page: its `label`, or its one collection's page label, a singleton's singular and a
 * list's plural; a route of several collections needs a label.
 *
 * @param placedRoute - The route, with its entries.
 * @param collections - Every collection, by slug.
 * @param translationNs - The config's `admin.translationNs`, which a label's `t` takes.
 * @returns The label.
 * @throws When a route of several collections gives none.
 */
export const prepareRouteLabel = (
  placedRoute: PlacedRoute,
  collections: Record<string, PreparedCollection>,
  translationNs: string | undefined
): ClientText => {
  const { route, entries } = placedRoute
  const where = `admin "routes" route "${route.slug}"`

  validateRouteLabel(placedRoute, where)

  if (route.label !== undefined) {
    return prepareConfigText(route.label, translationNs, `${where} label`)
  }

  const { singleton, labels } = collections[entries[0].collection]

  return singleton ? labels.singular : labels.plural
}
