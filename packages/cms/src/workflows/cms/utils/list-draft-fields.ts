import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "./is-draft-version"

/**
 * Lists the fields a language's draft changed since it began, which the next version of the draft
 * continues: the latest version's `draft_fields` while it is a draft.
 *
 * @param latestVersion - The language's latest version, if it has one.
 * @returns The fields, as `<row id>.<field>`, empty when the next save starts a draft.
 */
export const listDraftFields = (
  latestVersion: CmsVersionRecord | undefined
): string[] => (isDraftVersion(latestVersion) ? latestVersion.draft_fields : [])
