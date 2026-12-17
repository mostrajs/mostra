import { prepareConfigText } from "../../config/prepare-config-text"
import { prepareConfigValue } from "../../config/prepare-config-value"
import type { ClientText } from "../../config/types/text"
import type {
  CollectionAction,
  CollectionConfig,
} from "../../config/types/collection"
import type { ActionTargets } from "../types/action-targets"
import { buildDefaultActions } from "./build-default-actions"
import { validateSingletonActions } from "./validate-singleton-actions"
import { validateActions } from "./validate-actions"

/**
 * Resolves the buttons in the header of a collection's table. A list collection has its defaults, a `route`
 * button per child of its route and then **Create**, or the config's `actions`. Those are a list replacing
 * the defaults, or a function of them, run once. A singleton has none, as it has no table.
 *
 * @param config - The collection's config.
 * @param children - The slugs of the routes under the collection's, when its route shows it alone.
 * @param targets - The collections on a route and the routes, which an action may name.
 * @param translationNs - The config's `admin.translationNs`, which a link's label's `t` takes.
 * @param path - Where the config sits, for error messages.
 * @returns The actions, a link's label prepared.
 * @throws When a singleton names actions, the function throws or returns anything but a list of
 * actions, an action is not a known type, names no collection on a route or no route, or is a link without a label or an Admin
 * path, or the list holds **Create** twice.
 */
export const prepareCollectionActions = (
  config: CollectionConfig,
  children: string[],
  targets: ActionTargets,
  translationNs: string | undefined,
  path: string
): CollectionAction<ClientText>[] => {
  const configured = config.admin?.actions

  if (config.singleton) {
    validateSingletonActions(configured, path)

    return []
  }

  const defaults = buildDefaultActions(children)
  // The function gets a copy, so it cannot change the defaults; its result is checked below.
  const actions = validateActions(
    prepareConfigValue(
      configured ?? defaults,
      { defaultActions: [...defaults] },
      `${path}: the admin "actions" function`
    ),
    targets,
    path
  )

  return actions.map((action, index) =>
    action.type === "link"
      ? {
          ...action,
          label: prepareConfigText(
            action.label,
            translationNs,
            `${path}: admin "actions" [${index}] label`
          ),
        }
      : action
  )
}
