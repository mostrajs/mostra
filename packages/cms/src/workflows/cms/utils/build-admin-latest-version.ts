import type { AdminLatestVersion } from "../types/admin-document"
import type { CmsVersionRecord } from "../types/version-record"

/**
 * Builds what the Admin reads of a stream's latest version, which a save or publish sends back as
 * `mostra_base_version`.
 *
 * @param latest - The latest version, with its snapshot, if the stream has one.
 * @returns The version, `null` without one.
 */
export const buildAdminLatestVersion = (
  latest?: CmsVersionRecord | null
): AdminLatestVersion | null => {
  if (!latest) {
    return null
  }

  return {
    id: latest.id,
    version: latest.version,
    status: latest.status,
    change_type: latest.change_type,
    created_by: latest.created_by,
    created_at: latest.created_at,
    snapshot: latest.snapshot,
  }
}
