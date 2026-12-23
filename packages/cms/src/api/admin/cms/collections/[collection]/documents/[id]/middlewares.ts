import {
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
  type MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { ensureCollection } from "../../../../../../middlewares/ensure-collection"
import { isTranslationBody } from "../../../../../../middlewares/utils/is-translation-body"
import { verifyDocumentBody } from "../../../../../../middlewares/verify-document-body"
import {
  AdminCmsDocumentBaseVersion,
  AdminCmsDocumentStreamAction,
  AdminCmsDocumentTranslations,
  AdminGetCmsDocumentParams,
  AdminGetCmsDocumentVersionsParams,
} from "./validators"

const validateTranslations = validateAndTransformBody(
  AdminCmsDocumentTranslations
)

/**
 * Checks the shape of a language's save, a body with `mostra_locale`: `mostra_translations` keyed by row
 * id and then by field, and `mostra_base_version`. Every other body goes on to `verifyDocumentBody`. What
 * the translations hold is the workflow's to check, as it needs the stored document.
 *
 * @param req - The request.
 * @param res - The response.
 * @param next - Continues the chain, or hands it a 400.
 */
const verifyTranslationBody = async (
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

export const adminCmsDocumentMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/admin/cms/collections/:collection/documents/:id",
    methods: ["GET"],
    middlewares: [
      ensureCollection,
      validateAndTransformQuery(AdminGetCmsDocumentParams, {}),
    ],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id",
    methods: ["DELETE"],
    middlewares: [ensureCollection],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id",
    methods: ["POST"],
    // A save sends the whole document, past body-parser's default of 100 KB.
    bodyParser: { sizeLimit: "2mb" },
    middlewares: [ensureCollection, verifyTranslationBody, verifyDocumentBody],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id/publish",
    methods: ["POST"],
    middlewares: [
      ensureCollection,
      validateAndTransformBody(AdminCmsDocumentStreamAction),
    ],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id/unpublish",
    methods: ["POST"],
    middlewares: [
      ensureCollection,
      validateAndTransformBody(AdminCmsDocumentStreamAction),
    ],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id/discard",
    methods: ["POST"],
    middlewares: [
      ensureCollection,
      validateAndTransformBody(AdminCmsDocumentBaseVersion),
    ],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id/references",
    methods: ["GET"],
    middlewares: [ensureCollection],
  },
  {
    matcher: "/admin/cms/collections/:collection/documents/:id/versions",
    methods: ["GET"],
    middlewares: [
      ensureCollection,
      validateAndTransformQuery(AdminGetCmsDocumentVersionsParams, {}),
    ],
  },
  {
    matcher:
      "/admin/cms/collections/:collection/documents/:id/versions/:version_id",
    methods: ["GET"],
    middlewares: [ensureCollection],
  },
  {
    matcher:
      "/admin/cms/collections/:collection/documents/:id/versions/:version_id/restore",
    methods: ["POST"],
    middlewares: [
      ensureCollection,
      validateAndTransformBody(AdminCmsDocumentBaseVersion),
    ],
  },
]
