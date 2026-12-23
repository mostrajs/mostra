import type {
  DocumentTranslations,
  LiveTranslation,
  LiveTranslations,
} from "../../../lib/document"
import type { AdminDocumentLocale } from "../types/admin-document"
import type { CmsVersionRecord } from "../types/version-record"
import { buildAdminLatestVersion } from "./build-admin-document"

/**
 * Builds what the Admin reads of one language of a document.
 *
 * @param locale - The language, as Medusa spells it.
 * @param translations - What the form edits: the language's latest draft, or the live translations when
 * it has none, normalized.
 * @param latest - The language's latest version, if it has one.
 * @param live - The live translations of the document's rows in the language.
 * @returns The language's state.
 */
export const buildAdminDocumentLocale = (
  locale: string,
  translations: DocumentTranslations,
  latest: CmsVersionRecord | undefined,
  live: LiveTranslations
): AdminDocumentLocale => ({
  locale,
  translations,
  latest_version: buildAdminLatestVersion(latest),
  published: Object.values(live).some(hasFilledField),
})

/**
 * Tells whether a row's live translation holds a field that is not empty, as the store answers the base
 * value for an empty one.
 *
 * @param translation - The row's live translation.
 * @returns Whether one field is filled.
 */
const hasFilledField = ({ translations }: LiveTranslation): boolean =>
  Object.values(translations).some((value) => value !== "" && value != null)
