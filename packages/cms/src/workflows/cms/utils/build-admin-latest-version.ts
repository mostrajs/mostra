import type { AdminLatestVersion } from "../types/admin-document"
import type { CmsVersionRecord } from "../types/version-record"

/**
 * Builds what the Admin reads of a stream's latest version, which a save or publish sends back as
 * `mostra_base_version`.
 *
 * @param latestVersion - The latest version, with its snapshot, if the stream has one.
 * @returns The version, `null` without one.
 */
export const buildAdminLatestVersion = (
  latestVersion?: CmsVersionRecord | null
): AdminLatestVersion | null => {
  if (!latestVersion) {
    return null
  }

  return {
    id: latestVersion.id,
    version: latestVersion.version,
    status: latestVersion.status,
    change_type: latestVersion.change_type,
    created_by: latestVersion.created_by,
    created_at: latestVersion.created_at,
    snapshot: latestVersion.snapshot,
  }
}
