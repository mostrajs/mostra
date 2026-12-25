import { prepareConfigValue } from "./prepare-config-value"
import type {
  ClientText,
  ConfigText,
  Translate,
} from "./admin-shared/types/text"
import { validatePreparedText } from "./validate-prepared-text"

/**
 * Prepares a text of the config: a string as it is, or what its function returns for `{ t }`, whose `t`
 * names a translation in `options.ns` or the config's namespace. `t` throws nothing and only builds the
 * translation, so a problem is named once, here, rather than as a throw of the text's function.
 *
 * @param text - The text, or its function.
 * @param translationNs - The config's `admin.translationNs`, the namespace `t` takes when it names none.
 * @param place - The text's place, for error messages: `collection "page": field "title" label`.
 * @returns The text, or the translation.
 * @throws When the text is neither a string nor a function, the function throws or returns anything but
 * a string or a translation, or the translation does not fit.
 */
export const prepareConfigText = (
  text: ConfigText,
  translationNs: string | undefined,
  place: string
): ClientText => {
  /**
   * Names a translation, in `options.ns` or the config's namespace.
   *
   * @param key - The key.
   * @param options - i18next's options, with the namespace.
   * @returns The translation, checked once the function returns.
   */
  const t: Translate = (key, { ns = translationNs, ...options } = {}) => ({
    type: "translation",
    key,
    ns: ns as string,
    ...(Object.keys(options).length ? { options } : {}),
  })
  return validatePreparedText(
    text,
    prepareConfigValue(text, { t }, `${place}: the text function`),
    place
  )
}
