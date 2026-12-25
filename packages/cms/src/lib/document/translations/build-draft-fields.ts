import { DocumentStatus } from "../../collection"

export type DraftFieldsInput = {
  /** The version's stream: `null` for the base values, or a language's code. */
  locale: string | null
  status: DocumentStatus
  /** The `draft_fields` of the version the new one continues, empty when it starts a draft. */
  previousDraftFields: string[]
  /** The fields the new version changed. */
  changedFields: string[]
}

/**
 * Names the fields a language's draft changed since it began, once each: those of the version it
 * continues, then the new version's own. A published version and every version of the base stream name
 * none, as they have no draft to publish.
 *
 * @param input - The version's stream and status, and the fields to join.
 * @returns The draft's fields.
 */
export const buildDraftFields = ({
  locale,
  status,
  previousDraftFields,
  changedFields,
}: DraftFieldsInput): string[] => {
  if (locale === null || status === DocumentStatus.PUBLISHED) {
    return []
  }

  return [...new Set([...previousDraftFields, ...changedFields])]
}
