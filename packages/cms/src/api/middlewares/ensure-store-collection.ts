import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { CMS_MODULE } from "../../modules/cms"
import type CmsModuleService from "../../modules/cms/service"

/**
 * Lets a store request through only when `:collection` names a registered collection the store may
 * read, one whose config does not set `store: false`.
 *
 * An unknown slug and a collection kept out of the store answer the same 404, so the store does not tell
 * which collections exist; a config that does not resolve answers 500 with its problems.
 *
 * @param req - The request, whose `collection` param is checked.
 * @param _res - The response; the error handler writes it.
 * @param next - Continues the chain, or hands it the error.
 */
export const ensureStoreCollection = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  try {
    const cmsService = req.scope.resolve<CmsModuleService>(CMS_MODULE)
    const { collection } = await cmsService.getCollection(req.params.collection)

    if (!collection.inStore) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Collection "${req.params.collection}" was not found`
      )
    }

    next()
  } catch (error) {
    next(error)
  }
}
