import {
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { AdminCmsDocumentTranslations } from "../admin/cms/collections/[collection]/documents/[id]/validators"
import { isTranslationBody } from "./utils/is-translation-body"

const validateTranslations = validateAndTransformBody(
  AdminCmsDocumentTranslations
)

/**
 * Checks the shape of a language's save, a body with `mostra_locale` on a document's route:
 * `mostra_translations` keyed by row id and then by field, and `mostra_base_version`. Every other body
 * goes on to `verifyDocumentBody`. What the translations hold is the workflow's to check, as it needs
 * the stored document.
 *
 * @param req - The request.
 * @param res - The response.
 * @param next - Continues the chain, or hands it a 400.
 */
export const verifyTranslationBody = async (
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  if (!isTranslationBody(req)) {
    next()
    return
  }

  await validateTranslations(req, res, next)
}
