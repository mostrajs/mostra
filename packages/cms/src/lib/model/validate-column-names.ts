import { buildConfigError, RESERVED_NAME_PREFIX } from "../config"
import type { ModelDescription } from "./admin-shared/types/model-description"

/**
 * Checks that a model has no column or relation of the project's own whose name starts with the prefix of
 * Mostra's packages, and that no column the plugin reads is marked `.translatable()`.
 *
 * @param description - The description of the model of a collection, a block or the area model.
 * @param pluginNames - The columns and relations with the prefix that the plugin reads on this kind of model.
 * @param path - Where the config sits, for error messages.
 * @throws At the first name with the prefix that is not a known one, then at the first column with the
 * prefix marked `.translatable()`.
 */
export const validateColumnNames = (
  description: ModelDescription,
  pluginNames: string[],
  path: string
): void => {
  const strayPrefixed = [...description.columns, ...description.relations].find(
    ({ name }) =>
      name.startsWith(RESERVED_NAME_PREFIX) && !pluginNames.includes(name)
  )

  if (strayPrefixed) {
    throw buildConfigError(
      `${path}: "${strayPrefixed.name}" of ${description.name} starts with "${RESERVED_NAME_PREFIX}", a prefix that belongs to Mostra. Give it a name of your own`
    )
  }

  const translatablePluginColumn = description.columns.find(
    ({ name, translatable }) =>
      translatable && name.startsWith(RESERVED_NAME_PREFIX)
  )

  if (translatablePluginColumn) {
    throw buildConfigError(
      `${path}: "${translatablePluginColumn.name}" of ${description.name} is managed by the CMS, so it cannot be translatable`
    )
  }
}
