import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { CMS_MODULE } from "../../modules/cms"
import type CmsModuleService from "../../modules/cms/service"

/**
 * Lets a request through only when `:collection` names a registered collection.
 *
 * An unknown slug answers 404; a config that does not resolve answers 500 with its problems.
 *
 * @param req - The request, whose `collection` param is checked.
 * @param _res - The response; the error handler writes it.
 * @param next - Continues the chain, or hands it the error.
 */
export const ensureCollection = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  try {
    const cmsService = req.scope.resolve<CmsModuleService>(CMS_MODULE)

    await cmsService.getCollection(req.params.collection)
    next()
  } catch (error) {
    next(error)
  }
}
