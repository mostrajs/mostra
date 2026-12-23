import { normalizeLocale } from "@medusajs/framework/utils"
import type { Config } from "../../config"
import { validateDefaultLocale } from "./validate-default-locale"

/**
 * Resolves the base language of the documents, which Medusa records nowhere.
 *
 * @param localization - The config's `localization`.
 * @returns The code as Medusa spells it, such as `en-US`, or `null` when the config names none.
 * @throws When the code is not one of Medusa's locales.
 */
export const prepareDefaultLocale = (
  localization: Config["localization"]
): string | null => {
  if (!localization) {
    return null
  }

  validateDefaultLocale(localization.defaultLocale)

  return normalizeLocale(localization.defaultLocale)
}
