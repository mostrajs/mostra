/** The languages of the store as the Admin reads them, with the documents' base language. */
export type ClientLocalization = {
  /** The base language, from the config's `localization.defaultLocale`; `null` when it names none. */
  defaultLocale: string | null
  /**
   * Every locale of `store.supported_locales`, the base language included when the store lists it. A
   * document can be translated into each but the base language.
   */
  locales: string[]
}

/** What the CMS reads of Medusa's languages, for the Admin's projection. */
export type CmsLocalization = {
  /** The base language as the registry holds it. */
  default_locale: string | null
  /** The codes of `store.supported_locales`, the base language included when the store lists it. */
  store_locales: string[]
  /** The fields Medusa's translation settings list per model reference, empty for a model turned off. */
  translatable_fields: Record<string, string[]>
  /**
   * The `.translatable()` columns Medusa's translation settings leave out per model reference, every one
   * of a model turned off. Medusa drops their values from every read.
   */
  hidden_fields: Record<string, string[]>
}
