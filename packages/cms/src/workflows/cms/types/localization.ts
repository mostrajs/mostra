import type { ReferenceFields } from "../../../lib/document"

/** What the CMS reads of Medusa's languages, for the Admin's projection. */
export type CmsLocalization = {
  /** The base language as the registry holds it. */
  default_locale: string | null
  /**
   * The codes of `store.supported_locales`, as `normalizeLocale` spells them, the base language included when
   * the store lists it.
   */
  store_locales: string[]
  /** The fields Medusa's translation settings list per model reference, empty for a model turned off. */
  translatable_fields: ReferenceFields
  /**
   * The `.translatable()` columns Medusa's translation settings leave out per model reference, every one
   * of a model turned off. Medusa drops their values from every read.
   */
  hidden_fields: ReferenceFields
}
