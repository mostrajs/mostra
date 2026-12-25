import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  DocumentSchemaMode,
  formatDocumentErrors,
  findDocumentErrors,
} from "../../lib/document"
import { CMS_MODULE } from "../../modules/cms"
import type CmsModuleService from "../../modules/cms/service"
import { isTranslationBody } from "./utils/is-translation-body"

/**
 * Lets a document body through only when it fits its collection's shape, its areas included.
 *
 * In a collection without drafts every write goes live, so the body is checked as a publish, as the workflow
 * checks it. The fields a publish needs and the `minRows` and `maxRows` of each sent area are refused here
 * with the rest, not at a later save. Checks what needs no read. Unique values and the rest are the workflow's. A field the workflow fills, from
 * its `from` column or with its default when the body leaves it out, is not required here. The workflow
 * checks it once filled. On a route with `:id`, the body edits a stored document and may leave fields out. So
 * may the first save of a singleton. Only the required fields whose keys the body holds are required here
 * then. The workflow checks the rest of each validation scope the body touches. An empty field of an optional
 * scope passes while the body holds no other value of it, as the stored ones are not read yet. A field whose
 * column is not nullable does not pass. On a route with `:id`, `mostra_base_version`, the version the
 * editor's form showed, travels beside the columns as a whole number or `null`. A body with
 * `mostra_locale` on a route with `:id` saves a language, so `verifyTranslationBody` checks it and this
 * middleware lets it through. Runs after `ensureCollection`, so the collection is known.
 *
 * @param req - The request, whose body is checked against the `:collection` param.
 * @param _res - The response; the error handler writes it.
 * @param next - Continues the chain, or hands it a 400 with one `<path>: <message>` line per problem.
 */
export const verifyDocumentBody = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  if (isTranslationBody(req)) {
    next()
    return
  }

  try {
    const cmsService = req.scope.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      req.params.collection
    )
    const { mostra_base_version: baseVersion, ...document } = (req.body ??
      {}) as Record<string, unknown>

    if (
      req.params.id &&
      baseVersion !== undefined &&
      baseVersion !== null &&
      !Number.isInteger(baseVersion)
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "mostra_base_version: Expected a whole number or null"
      )
    }

    const partial = Boolean(req.params.id) || collection.singleton
    const errors = findDocumentErrors(
      registry,
      collection,
      req.params.id ? document : req.body,
      {
        mode: collection.drafts
          ? DocumentSchemaMode.SHAPE
          : DocumentSchemaMode.PUBLISH,
        beforeFill: true,
        partial,
        scopes: partial ? collection.validationScopes : undefined,
      }
    )

    if (errors.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        formatDocumentErrors(errors)
      )
    }

    next()
  } catch (error) {
    next(error)
  }
}
