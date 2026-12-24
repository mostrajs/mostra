import { buildConfigError, RESERVED_NAME_PREFIX } from "../config"
import type { ModelDescription } from "./admin-shared/types/model-description"

/**
 * Checks that a model has no column or relation of the project's own whose name starts with the prefix of
 * Mostra's packages, and that no column the plugin reads is marked `.translatable()`.
 *
 * @param model - The model of a collection, a block or the area model.
 * @param known - The columns and relations with the prefix that the plugin reads on this kind of model.
 * @param path - Where the config sits, for error messages.
 * @throws At the first name with the prefix that is not a known one, then at the first column with the
 * prefix marked `.translatable()`.
 */
export const validateColumnNames = (
  model: ModelDescription,
  known: string[],
  path: string
): void => {
  const unknown = [...model.columns, ...model.relations].find(
    ({ name }) => name.startsWith(RESERVED_NAME_PREFIX) && !known.includes(name)
  )

  if (unknown) {
    throw buildConfigError(
      `${path}: "${unknown.name}" of ${model.name} starts with "${RESERVED_NAME_PREFIX}", a prefix that belongs to Mostra. Give it a name of your own`
    )
  }

  const translated = model.columns.find(
    ({ name, translatable }) =>
      translatable && name.startsWith(RESERVED_NAME_PREFIX)
  )

  if (translated) {
    throw buildConfigError(
      `${path}: "${translated.name}" of ${model.name} is managed by the CMS, so it cannot be translatable`
    )
  }
}
