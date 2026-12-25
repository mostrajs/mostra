import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { CollectionFlags } from "../types/collection"

export type GetCmsCollectionInput = {
  /** The collection's slug. */
  collection: string
}

/**
 * Reads a collection's options from the registry and returns them, so a workflow's `when()` conditions,
 * which cannot read the registry while the workflow is composed, can branch on them.
 *
 * @throws `NOT_FOUND` for an unknown collection.
 */
export const getCmsCollectionStep = createStep(
  "get-cms-collection",
  async (input: GetCmsCollectionInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { collection } = await cmsService.getCollection(input.collection)

    return new StepResponse<CollectionFlags>({
      slug: collection.slug,
      drafts: collection.drafts,
      singleton: collection.singleton,
    })
  }
)
