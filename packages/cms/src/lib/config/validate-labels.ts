import { buildConfigError } from "./build-config-error"

/**
 * Checks that the config gives a labels object, which a JS config can leave out and the types do not.
 *
 * @param labels - The labels, as the config gives them.
 * @param path - Where the config sits, for error messages.
 * @throws When they are no object.
 */
export const validateLabels = (labels: unknown, path: string): void => {
  if (typeof labels !== "object" || labels === null) {
    throw buildConfigError(`${path}: "labels" needs a singular and a plural`)
  }
}
