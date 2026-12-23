import { normalizeLocale } from "@medusajs/framework/utils"
import { buildConfigError } from "../../config"
import { MEDUSA_LOCALES } from "../constants/medusa-locales"

/**
 * Checks the config's base language: one of the locales Medusa seeds, in any case, such as `en-US`.
 *
 * @param defaultLocale - The config's `localization.defaultLocale`.
 * @throws When it is not one of them.
 */
export const validateDefaultLocale = (defaultLocale: unknown): void => {
  if (typeof defaultLocale !== "string" || !isMedusaLocale(defaultLocale)) {
    throw buildConfigError(
      `localization.defaultLocale: "${String(defaultLocale)}" is not one of Medusa's locales, such as "en-US". Settings → Store lists them`
    )
  }
}

/**
 * Tells whether a code is one of the locales Medusa seeds, once spelled as Medusa stores it.
 *
 * @param code - The code.
 * @returns Whether Medusa's catalogue holds it.
 */
const isMedusaLocale = (code: string): boolean =>
  MEDUSA_LOCALES.includes(normalizeLocale(code))
