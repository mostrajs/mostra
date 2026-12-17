import type { ConfigText, ClientText } from "../../config/types/text"
import { prepareConfigText } from "../../config/prepare-config-text"

/**
 * Prepares a text the config may leave out.
 *
 * @param text - The text, if given.
 * @param translationNs - The config's `admin.translationNs`.
 * @param where - The text's place, for error messages.
 * @returns The prepared text, or `undefined` when left out.
 */
export const prepareOptionalText = (
  text: ConfigText | undefined,
  translationNs: string | undefined,
  where: string
): ClientText | undefined =>
  text === undefined ? undefined : prepareConfigText(text, translationNs, where)
