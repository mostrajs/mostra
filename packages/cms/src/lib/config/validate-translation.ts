import type { TranslatedText } from "./admin-shared/types/text"
import { buildConfigError } from "./build-config-error"
import { hasPlainOptions } from "./utils/has-plain-options"

/**
 * Checks a translation a text's function returned: a key, a namespace and options of texts, numbers or
 * booleans.
 *
 * @param translation - What the function returned, when it is an object.
 * @param where - The text's place, for error messages.
 * @returns The translation.
 * @throws When the key or the namespace is missing or empty, or an option is anything else.
 */
export const validateTranslation = (
  translation: Partial<TranslatedText>,
  where: string
): TranslatedText => {
  const { key, ns, options } = translation

  if (typeof key !== "string" || !key) {
    throw buildConfigError(`${where}: a translation needs a key`)
  }

  if (typeof ns !== "string" || !ns) {
    throw buildConfigError(
      `${where}: the translation "${key}" names no namespace, and the config sets no admin.translationNs`
    )
  }

  if (!hasPlainOptions(options)) {
    throw buildConfigError(
      `${where}: the options of the translation "${key}" must be texts, numbers or booleans`
    )
  }

  return { type: "translation", key, ns, ...(options && { options }) }
}
