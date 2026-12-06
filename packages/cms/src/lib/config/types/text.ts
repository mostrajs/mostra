import type { ConfigValue } from "./config-value"
/** i18next's options a translation carries, such as `context`, `count` or a value it interpolates. */
export type TranslationOptions = Record<string, string | number | boolean>

/**
 * A text the Admin translates in the editor's language: a key of an i18next namespace, with i18next's
 * options. Only `t` makes one; the Admin resolves it as `t(key, { ...options, ns })`.
 */
export type TranslatedText = {
  type: "translation"
  key: string
  ns: string
  options?: TranslationOptions
}

/**
 * Names a translation. `options.ns` names its namespace - any, Medusa's `translation` included, as a
 * text only reads it; left out, it is the config's `admin.translationNs`.
 */
export type Translate = (
  key: string,
  options?: TranslationOptions & { ns?: string }
) => TranslatedText

/**
 * A text of the config the Admin shows: a string, shown as written in every language, or a function given
 * `{ t }`, which returns a string or a translation, e.g. `({ t }) => t("page.singular")`.
 */
export type ConfigText = ConfigValue<
  string,
  { t: Translate },
  string | TranslatedText
>

/** A text of the config once the registry prepared it: a string, or a translation for the Admin. */
export type ClientText = string | TranslatedText
