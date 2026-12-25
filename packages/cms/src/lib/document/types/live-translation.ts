/** A row's translation as the Translation module stores it: its record's id and its values, as text. */
export type LiveTranslation = {
  id: string
  translations: Record<string, unknown>
}

/** The live translations of a document's rows in one language, keyed by row id. */
export type LiveTranslations = Record<string, LiveTranslation>
