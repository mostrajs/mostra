import type { CmsVersionRecord } from "../types/version-record"
import { isDraftVersion } from "./is-draft-version"

/**
 * Lists the fields a language's draft changed since it began, which the next version of the draft
 * continues: the latest version's `draft_fields` while it is a draft.
 *
 * @param latest - The language's latest version, if it has one.
 * @returns The fields, as `<row id>.<field>`, empty when the next save starts a draft.
 */
export const listDraftFields = (
  latest: CmsVersionRecord | undefined
): string[] => (isDraftVersion(latest) ? latest.draft_fields : [])
