/** The languages of the store as the Admin reads them, with the documents' base language. */
export type ClientLocalization = {
  /** The base language, from the config's `localization.defaultLocale`; `null` when it names none. */
  defaultLocale: string | null
  /**
   * Every locale of `store.supported_locales`, as `normalizeLocale` spells it, the base language included
   * when the store lists it. A document can be translated into each but the base language.
   */
  locales: string[]
}
