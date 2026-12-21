import { buildConfigError } from "../../config"
import type { PlacedRoute } from "../admin-shared/types/route"

/**
 * Checks that a route of several collections gives a `label`, as no one collection names its page.
 *
 * @param placed - The route, with its entries.
 * @param where - The route's place, for error messages.
 * @throws When a route of several collections gives no label.
 */
export const validateRouteLabel = (
  { route, entries }: PlacedRoute,
  where: string
): void => {
  if (route.label === undefined && entries.length > 1) {
    throw buildConfigError(
      `${where} needs a "label", as it shows several collections`
    )
  }
}
