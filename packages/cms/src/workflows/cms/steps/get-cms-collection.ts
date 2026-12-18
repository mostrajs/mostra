import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getCollection } from "../../../lib/registry/container/get-collection"
import type { CollectionOptions } from "../types/collection"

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
    const { collection } = getCollection(container, input.collection)

    return new StepResponse<CollectionOptions>({
      slug: collection.slug,
      drafts: collection.drafts,
      singleton: collection.singleton,
    })
  }
)
