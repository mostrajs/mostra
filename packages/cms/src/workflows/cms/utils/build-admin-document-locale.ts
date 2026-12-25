import {
  type DocumentTranslations,
  hasLiveTranslation,
  type LiveTranslations,
} from "../../../lib/document"
import type { AdminDocumentLocale } from "../types/admin-document"
import type { CmsVersionRecord } from "../types/version-record"
import { buildAdminLatestVersion } from "./build-admin-latest-version"

/**
 * Builds what the Admin reads of one language of a document.
 *
 * @param locale - The language, as Medusa spells it.
 * @param translations - What the form edits: the language's latest draft, or the live translations when
 * it has none, normalized.
 * @param latestVersion - The language's latest version, if it has one.
 * @param live - The live translations of the document's rows in the language.
 * @returns The language's state.
 */
export const buildAdminDocumentLocale = (
  locale: string,
  translations: DocumentTranslations,
  latestVersion: CmsVersionRecord | undefined,
  live: LiveTranslations
): AdminDocumentLocale => ({
  locale,
  translations,
  latest_version: buildAdminLatestVersion(latestVersion),
  published: hasLiveTranslation(live),
})
