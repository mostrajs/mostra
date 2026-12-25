import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { SINGLETON_EXISTS_MESSAGE } from "../../../lib/collection"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import { SingletonOperation } from "../constants/singleton-operation"

export type ValidateCmsSingletonInput = {
  /** The collection's slug. */
  collection: string
  /** The write to check. */
  operation: SingletonOperation
  /** For a create, how many live documents the collection holds. */
  count?: number
}

/**
 * Refuses a write that would leave a singleton with other than one document: a create while its document
 * exists, and any delete. A list collection passes.
 *
 * The message names no collection: its label may be a key of the Admin's translations.
 *
 * @throws `NOT_ALLOWED` when the write is refused.
 */
export const validateCmsSingletonStep = createStep(
  "validate-cms-singleton",
  async (input: ValidateCmsSingletonInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { collection } = await cmsService.getCollection(input.collection)

    if (!collection.singleton) {
      return new StepResponse<void>(undefined)
    }

    if (input.operation === SingletonOperation.DELETE) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This collection holds one document, which cannot be deleted. Edit it instead."
      )
    }

    if (input.count) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        SINGLETON_EXISTS_MESSAGE
      )
    }

    return new StepResponse<void>(undefined)
  }
)
