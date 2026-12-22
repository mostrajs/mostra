import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"

/** How many versions a document keeps when the config sets no limit. */
const DEFAULT_MAX_PER_DOCUMENT = 50

/**
 * Reads how many versions a document keeps: the config's `versions.maxPerDocument`, 50 by default. A
 * workflow's `when()` cannot read the config while the workflow is composed, so it branches on this.
 */
export const getCmsVersionLimitStep = createStep(
  "get-cms-version-limit",
  async (_input: void, { container }) => {
    const config = container.resolve<CmsModuleService>(CMS_MODULE).getConfig()

    return new StepResponse<number>(
      config?.versions?.maxPerDocument ?? DEFAULT_MAX_PER_DOCUMENT
    )
  }
)
