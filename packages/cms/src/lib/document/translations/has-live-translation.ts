import type {
  LiveTranslation,
  LiveTranslations,
} from "../types/live-translation"
import { isEmptyTranslation } from "./utils/is-empty-translation"

/**
 * Tells whether the store answers a translation of a document in a language: one row's live translation
 * holds a field that is not empty, as the store answers the base value for an empty one.
 *
 * @param live - The live translations of the document's rows in the language.
 * @returns Whether one field of one row is translated.
 */
export const hasLiveTranslation = (live: LiveTranslations): boolean =>
  Object.values(live).some(hasFilledField)

/**
 * Tells whether a row's live translation holds a field that is not empty.
 *
 * @param translation - The row's live translation.
 * @returns Whether one field is filled.
 */
const hasFilledField = ({ translations }: LiveTranslation): boolean =>
  Object.values(translations).some((value) => !isEmptyTranslation(value))
