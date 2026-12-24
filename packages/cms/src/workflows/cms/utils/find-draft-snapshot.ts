import type { DocumentTranslations } from "../../../lib/document"
import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "./is-draft-version"

/**
 * Finds the translations of a language's draft: the latest version's snapshot while it is a draft.
 *
 * @param latestVersion - The language's latest version, with its snapshot, if it has one.
 * @returns The draft's translations, or `null` when the language has no draft and the next save starts
 * one.
 */
export const findDraftSnapshot = (
  latestVersion: CmsVersionRecord | undefined
): DocumentTranslations | null =>
  isDraftVersion(latestVersion)
    ? ((latestVersion.snapshot ?? {}) as DocumentTranslations)
    : null
