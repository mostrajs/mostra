import { RESERVED_TRANSLATION_NS } from "../constants/translation-namespaces"
import { buildConfigError } from "../../config/build-config-error"

/**
 * Checks the namespace of the config's Admin texts.
 *
 * @param translationNs - The config's `admin.translationNs`.
 * @returns The namespace, or `undefined` when left out.
 * @throws When it is empty, Medusa's or one of the plugin's own.
 */
export const validateTranslationNs = (
  translationNs: string | undefined
): string | undefined => {
  if (
    translationNs === "" ||
    (translationNs !== undefined &&
      RESERVED_TRANSLATION_NS.includes(translationNs))
  ) {
    throw buildConfigError(
      `admin: "translationNs" needs a namespace of the project's own, not "${translationNs}"`
    )
  }

  return translationNs
}
