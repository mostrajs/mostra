import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks that a singleton names no actions, as it has no table whose header holds them.
 *
 * @param configured - The config's `admin.actions`.
 * @param path - Where the config sits, for error messages.
 * @throws When it names some.
 */
export const validateSingletonActions = (
  configured: unknown,
  path: string
): void => {
  if (configured) {
    throw buildConfigError(
      `${path}: a singleton takes no admin "actions", as it has no table`
    )
  }
}
