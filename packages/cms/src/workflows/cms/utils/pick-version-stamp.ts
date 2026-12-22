import type { CmsVersionRecord, CmsVersionStamp } from "../types/version-record"

/**
 * Copies what a check reads of a version, without its snapshot.
 *
 * @param version - The version, or none for a document saved before versions.
 * @returns Its number, status and author, or `undefined` without a version.
 */
export const pickVersionStamp = (
  version: CmsVersionRecord | undefined
): CmsVersionStamp | undefined => {
  if (!version) {
    return undefined
  }

  return {
    version: version.version,
    status: version.status,
    created_by: version.created_by,
  }
}
