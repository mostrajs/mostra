import { buildConfigError } from "../config/build-config-error"
import { RESERVED_PREFIX } from "../config/constants/reserved-prefix"
import type { ModelDescription } from "./types/model-description"

/**
 * Checks that a model has no column or relation of the project's own whose name starts with the prefix of
 * Mostra's packages.
 *
 * @param model - The model of a collection, a block or the area model.
 * @param known - The columns and relations with the prefix that the plugin reads on this kind of model.
 * @param path - Where the config sits, for error messages.
 * @throws At the first name with the prefix that is not a known one.
 */
export const validateColumnNames = (
  model: ModelDescription,
  known: string[],
  path: string
): void => {
  const unknown = [...model.columns, ...model.relations].find(
    ({ name }) => name.startsWith(RESERVED_PREFIX) && !known.includes(name)
  )

  if (unknown) {
    throw buildConfigError(
      `${path}: "${unknown.name}" of ${model.name} starts with "${RESERVED_PREFIX}", a prefix that belongs to Mostra. Give it a name of your own`
    )
  }
}
