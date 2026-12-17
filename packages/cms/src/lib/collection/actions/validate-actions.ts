import type { ActionTargets } from "../types/action-targets"
import type { CollectionAction } from "../../config/types/collection"
import { buildConfigError } from "../../config/build-config-error"
import { validateAction } from "./validate-action"

/**
 * Checks the actions of a collection's header: a list, each action as `validateAction` takes it, and
 * **Create** once.
 *
 * @param actions - The actions, as the config or its function gave them.
 * @param targets - The collections on a route and the routes.
 * @param path - Where the config sits, for error messages.
 * @returns The actions.
 * @throws At the first problem.
 */
export const validateActions = (
  actions: unknown,
  targets: ActionTargets,
  path: string
): CollectionAction[] => {
  if (!Array.isArray(actions)) {
    throw buildConfigError(`${path}: admin "actions" must be a list of actions`)
  }

  actions.forEach((action, index) =>
    validateAction(action, `${path}: admin "actions" [${index}]`, targets)
  )

  if (actions.filter(({ type }) => type === "create").length > 1) {
    throw buildConfigError(`${path}: admin "actions" holds "create" twice`)
  }

  return actions as CollectionAction[]
}
