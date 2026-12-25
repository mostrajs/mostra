import { buildConfigError } from "../../config"

/**
 * Checks that a singleton names no actions, as it has no table whose header holds them.
 *
 * @param configuredActions - The config's `admin.actions`.
 * @param path - Where the config sits, for error messages.
 * @throws When it names some.
 */
export const validateSingletonActions = (
  configuredActions: unknown,
  path: string
): void => {
  if (configuredActions) {
    throw buildConfigError(
      `${path}: a singleton takes no admin "actions", as it has no table`
    )
  }
}
