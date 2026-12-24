import { ActionType, type CollectionAction } from "../../config"

/**
 * Builds a list collection's default actions: a `route` button per child of its route, in order, then
 * **Create**.
 *
 * @param childRouteSlugs - The slugs of the routes under the collection's, when its route shows it alone.
 * @returns The defaults.
 */
export const buildDefaultActions = (
  childRouteSlugs: string[]
): CollectionAction[] => [
  ...childRouteSlugs.map((childRouteSlug) => ({
    type: ActionType.ROUTE as const,
    route: childRouteSlug,
  })),
  { type: ActionType.CREATE },
]
