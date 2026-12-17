import type { PlacedRoute } from "../types/route"
import type { PreparedCollection } from "../../collection/types/collection"
import type { ClientText } from "../../config/types/text"
import { prepareConfigText } from "../../config/prepare-config-text"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Names a route's page: its `label`, or its one collection's page label, a singleton's singular and a
 * list's plural; a route of several collections needs a label.
 *
 * @param placed - The route, with its entries.
 * @param collections - Every collection, by slug.
 * @param translationNs - The config's `admin.translationNs`, which a label's `t` takes.
 * @returns The label.
 * @throws When a route of several collections gives none.
 */
export const prepareRouteLabel = (
  { route, entries }: PlacedRoute,
  collections: Record<string, PreparedCollection>,
  translationNs: string | undefined
): ClientText => {
  const where = `admin "routes" route "${route.slug}"`

  if (route.label !== undefined) {
    return prepareConfigText(route.label, translationNs, `${where} label`)
  }

  if (entries.length > 1) {
    throw buildConfigError(
      `${where} needs a "label", as it shows several collections`
    )
  }

  const { singleton, labels } = collections[entries[0].collection]

  return singleton ? labels.singular : labels.plural
}
