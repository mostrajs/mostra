import type { DocumentTranslations } from "../../../lib/document"
import type { CmsVersionRecord } from "../types/version-record"

/**
 * Picks the translations of a language's draft: the latest version's snapshot while it is a draft.
 *
 * @param latest - The language's latest version, with its snapshot, if it has one.
 * @returns The draft's translations, or `null` when the language has no draft and the next save starts
 * one.
 */
export const pickDraftSnapshot = (
  latest: CmsVersionRecord | undefined
): DocumentTranslations | null =>
  latest?.status === "draft"
    ? ((latest.snapshot ?? {}) as DocumentTranslations)
    : null
