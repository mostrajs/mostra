import type { ClientCollection } from "../../../../../lib/collection/admin-shared"
import type { RegistryRoute } from "../../../../../lib/registry/admin-shared"
import { buildPath } from "./build-path"
import { formatCollectionPageLabel } from "./format-collection-page-label"
import { ActionType } from "../../../../../lib/config/admin-shared"

/** A button in the header of a `DataTable`: its label and where it goes. */
export type HeaderAction = { label: string; to: string }

/** What a list's header buttons name besides the list: the collections and the routes. */
export type HeaderActionTargets = {
  collections: Pick<
    ClientCollection,
    "slug" | "singleton" | "labels" | "admin"
  >[]
  routes: Pick<RegistryRoute<string>, "slug" | "label">[]
}

/**
 * Turns a list's resolved actions into the buttons of its table's header: **Create** opens the create
 * modal of the list's table, named by its key on the page; a collection's action its route's page under
 * its page label; a route's action its page under the route's label; a link its path under its label.
 *
 * @param collection - The list whose table shows the buttons.
 * @param tableKey - The table's key on the route's page.
 * @param targets - The collections and the routes an action names.
 * @param createLabel - The dashboard's label of **Create**, in the Admin's language.
 * @returns The buttons, in the actions' order; an action naming a collection or a route the list lacks
 * is left out.
 */
export const buildHeaderActions = (
  collection: Pick<ClientCollection, "admin">,
  tableKey: string,
  { collections, routes }: HeaderActionTargets,
  createLabel: string
): HeaderAction[] =>
  collection.admin.actions.flatMap((action): HeaderAction[] => {
    if (action.type === ActionType.CREATE) {
      return [{ label: createLabel, to: `tables/${tableKey}/create` }]
    }

    if (action.type === ActionType.LINK) {
      return [{ label: action.label, to: action.to }]
    }

    if (action.type === ActionType.ROUTE) {
      const route = routes.find(({ slug }) => slug === action.route)

      return route ? [{ label: route.label, to: buildPath(route.slug) }] : []
    }

    const target = collections.find(({ slug }) => slug === action.collection)

    return target
      ? [
          {
            label: formatCollectionPageLabel(target),
            to: buildPath(target.admin.route),
          },
        ]
      : []
  })
