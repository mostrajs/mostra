import type { CmsVersionRecord } from "../types/version-record"
import { DocumentStatus } from "../../../lib/collection"

/**
 * Tells whether a version is a draft, so it waits to be published and the next save continues it.
 *
 * @param version - The version, or `null` or `undefined` for a stream without versions.
 * @returns Whether its status is `draft`.
 */
export const isDraftVersion = <
  Version extends Pick<CmsVersionRecord, "status">,
>(
  version: Version | null | undefined
): version is Version => version?.status === DocumentStatus.DRAFT
