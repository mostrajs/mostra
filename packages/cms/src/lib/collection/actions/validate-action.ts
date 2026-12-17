import type { ActionTargets } from "../types/action-targets"
import { ACTION_TYPES } from "../constants/table"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks one action: a known type, a `collection` naming a collection on a route and a `route` naming a
 * route, whose page the button opens, a `link` with a label and an Admin path.
 *
 * @param action - The action, as the config gave it.
 * @param where - The action's place, for error messages.
 * @param targets - The collections on a route and the routes.
 * @throws At the first problem.
 */
export const validateAction = (
  action: unknown,
  where: string,
  targets: ActionTargets
): void => {
  const { type, collection, route, label, to } = (action ?? {}) as Record<
    string,
    unknown
  >

  if (typeof type !== "string" || !ACTION_TYPES.includes(type)) {
    throw buildConfigError(
      `${where}: needs a type of ${ACTION_TYPES.join(", ")}`
    )
  }

  if (
    type === "collection" &&
    (typeof collection !== "string" ||
      !targets.collections.includes(collection))
  ) {
    throw buildConfigError(
      `${where}: "collection" "${String(collection)}" is no collection on a route, whose page the button would open`
    )
  }

  if (
    type === "route" &&
    (typeof route !== "string" || !targets.routes.includes(route))
  ) {
    throw buildConfigError(`${where}: "route" "${String(route)}" is no route`)
  }

  // A label is a text or a function of the config, which prepareConfigText checks once this passes.
  const hasLabel =
    typeof label === "function" ||
    (typeof label === "string" && Boolean(label.trim()))

  if (
    type === "link" &&
    (!hasLabel || typeof to !== "string" || !to.startsWith("/"))
  ) {
    throw buildConfigError(
      `${where}: a link needs a "label" and a "to" starting with "/"`
    )
  }
}
