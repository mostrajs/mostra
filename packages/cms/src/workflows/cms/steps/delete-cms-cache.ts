import type { ICachingModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

export type DeleteCmsCacheInput = {
  /** The tags to clear, as `prepare-cms-cache-tags` decides them. */
  tags: string[]
}

/**
 * Clears the tags of the Caching Module a write made stale, so the store's next read answers the write.
 * Module events clear the same tags, but only after the workflow ends, too late for a read that follows
 * at once.
 *
 * Without the Caching Module, or without tags, it does nothing. It has no compensation: after a rollback
 * the next read fills the cache again from what is stored.
 */
export const deleteCmsCacheStep = createStep(
  "delete-cms-cache",
  async (input: DeleteCmsCacheInput, { container }) => {
    const caching = container.resolve<ICachingModuleService | undefined>(
      Modules.CACHING,
      { allowUnregistered: true }
    )

    if (caching && input.tags.length) {
      await caching.clear({ tags: input.tags })
    }

    return new StepResponse(undefined)
  }
)
