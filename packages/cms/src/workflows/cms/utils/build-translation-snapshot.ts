import {
  type DocumentTranslations,
  listChangedTranslations,
} from "../../../lib/document"
import type { PrepareCmsVersionSnapshotOutput } from "../types/version-snapshot"

/**
 * Builds what a language's version stores: its translations as they come, already normalized, and the
 * fields they changed, as `<row id>.<field>`.
 *
 * @param translations - The language's translations, keyed by row id.
 * @param previous - What they are compared with: the version before, or the live translations when the
 * version starts a draft; with none, nothing counts as changed.
 * @returns The snapshot and its changed fields.
 */
export const buildTranslationSnapshot = (
  translations: Record<string, unknown>,
  previous: Record<string, unknown> | null
): PrepareCmsVersionSnapshotOutput => {
  const snapshot = translations as DocumentTranslations

  return {
    snapshot,
    changed_fields: previous
      ? listChangedTranslations(snapshot, previous as DocumentTranslations)
      : [],
  }
}
