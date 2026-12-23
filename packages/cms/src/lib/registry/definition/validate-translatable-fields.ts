import { buildConfigError } from "../../config"
import type { RegistryField } from "../../field"

/**
 * Checks that a config with a translatable field names the base language of its documents, so a value
 * of the base language is never saved as a translation, and the base language never gets a second
 * stream of versions.
 *
 * @param models - Each collection's and block's fields, with where its config sits.
 * @param defaultLocale - The registry's base language, `null` when the config names none.
 * @throws When a field is translatable and the config names no base language.
 */
export const validateTranslatableFields = (
  models: { path: string; fields: RegistryField[] }[],
  defaultLocale: string | null
): void => {
  if (defaultLocale || !hasTranslatableField(models)) {
    return
  }

  throw buildConfigError(
    `localization.defaultLocale: the config has translatable fields, so it needs the base language of the documents, such as "en-US"`
  )
}

/**
 * Tells whether a field of a collection or a block is on a `.translatable()` column.
 *
 * @param models - Each collection's and block's fields.
 * @returns Whether one of the fields is translatable.
 */
const hasTranslatableField = (models: { fields: RegistryField[] }[]): boolean =>
  models
    .flatMap(({ fields }) => fields)
    .some(({ translatable }) => translatable)
