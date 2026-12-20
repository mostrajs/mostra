import type {
  ConfigText,
  ClientText,
  TranslatedText,
} from "./admin-shared/types/text"
import { validateTranslation } from "./validate-translation"
import { buildConfigError } from "./build-config-error"

/**
 * Checks what a text of the config came to: a string, or a translation its function returned.
 *
 * @param text - The text, or its function, as the config gives it.
 * @param prepared - The text, or what its function returned.
 * @param where - The text's place, for error messages.
 * @returns The text, or the translation.
 * @throws When it is neither, or the translation does not fit.
 */
export const validatePreparedText = (
  text: ConfigText,
  prepared: unknown,
  where: string
): ClientText => {
  if (typeof prepared === "string") {
    return prepared
  }

  if (
    typeof text === "function" &&
    typeof prepared === "object" &&
    prepared !== null &&
    (prepared as { type?: unknown }).type === "translation"
  ) {
    return validateTranslation(prepared as Partial<TranslatedText>, where)
  }

  throw buildConfigError(
    typeof text === "function"
      ? `${where}: the text function must return a text or a translation from t`
      : `${where} must be a text or a function of { t }`
  )
}
