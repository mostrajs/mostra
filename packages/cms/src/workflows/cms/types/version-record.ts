import type { DocumentStatus } from "../../../lib/collection"
import type { CmsVersionChangeType } from "../../../modules/cms/types/version-change-type"
/** A version as the workflows read it; `snapshot` only when asked for. */
export type CmsVersionRecord = {
  id: string
  collection: string
  document_id: string
  /** Its stream: `null` for the base values, or a language's code. */
  locale: string | null
  version: number
  status: DocumentStatus
  change_type: CmsVersionChangeType
  restored_from: number | null
  latest: boolean
  changed_fields: string[]
  /** In a language's draft, the fields the draft changed since it began; empty otherwise. */
  draft_fields: string[]
  created_by: string | null
  created_at: string | Date
  snapshot?: Record<string, unknown>
}

/** What a check reads of a version: its number, its status and who recorded it. */
export type CmsVersionStamp = Pick<
  CmsVersionRecord,
  "version" | "status" | "created_by"
>
