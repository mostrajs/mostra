import { MedusaError } from "@medusajs/framework/utils"

/**
 * Refuses the base language as a language to translate into: its values are the document's own columns,
 * and its versions are the base stream's.
 *
 * @param locale - The language, as Medusa spells it.
 * @param defaultLocale - The base language, `null` in a config without translatable fields.
 * @throws `INVALID_DATA` when the language is the base language.
 */
export const validateNotBaseLocale = (
  locale: string,
  defaultLocale: string | null
): void => {
  if (locale === defaultLocale) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `"${locale}" is the base language. Its values are the document's own, so they have no translation.`
    )
  }
}
