import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CmsVersionRecord } from "../types/version-record"
import { DocumentStatus } from "../../../lib/collection"

export type PrepareCmsOldVersionsInput = {
  /** A document's live versions, newest first. */
  versions: CmsVersionRecord[]
  /** How many versions a document keeps, as `get-cms-version-limit` reads it. */
  limit: number
}

/**
 * Picks the versions over the limit: the oldest beyond it, never the latest nor the newest published one,
 * which the Admin edits and the history restores.
 *
 * Returns the ids to delete, none while the document is within the limit.
 */
export const prepareCmsOldVersionsStep = createStep(
  "prepare-cms-old-versions",
  async (input: PrepareCmsOldVersionsInput) => {
    const latestPublished = input.versions.find(
      ({ status }) => status === DocumentStatus.PUBLISHED
    )
    const oldVersions = input.versions
      .slice(input.limit)
      .filter(({ id, latest }) => !latest && id !== latestPublished?.id)

    return new StepResponse<string[]>(oldVersions.map(({ id }) => id))
  }
)
