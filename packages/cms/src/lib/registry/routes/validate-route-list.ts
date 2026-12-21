import { buildConfigError } from "../../config"

/**
 * Checks that a level of the routes' tree is a list.
 *
 * @param routes - The level's routes, as the config gave them.
 * @param where - The level's place, for error messages.
 * @throws When the level is no list.
 */
export const validateRouteList = (routes: unknown, where: string): void => {
  // A JS config can give anything here, which the types do not allow.
  if (!Array.isArray(routes)) {
    throw buildConfigError(`${where} must be a list of routes`)
  }
}
