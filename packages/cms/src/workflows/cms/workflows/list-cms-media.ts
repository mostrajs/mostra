import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { listCmsMediaStep } from "../steps/list-cms-media"
import { validateCmsMediaSearchStep } from "../steps/validate-cms-media-search"
import type { MediaListQuery } from "../../../lib/media-provider"

/**
 * Searches the media provider's records for the Admin's library.
 *
 * Step order:
 *   1. validateCmsMediaSearchStep - refuses a config without a provider, or a provider without `list`
 *   2. listCmsMediaStep - runs the provider's `list`
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const listCmsMediaWorkflow = createWorkflow(
  "list-cms-media",
  (input: MediaListQuery) => {
    validateCmsMediaSearchStep()

    const page = listCmsMediaStep(input)

    return new WorkflowResponse(page)
  }
)
