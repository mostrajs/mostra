import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { deleteCmsDocumentWorkflow } from "../../../../../../../workflows/cms/workflows/delete-cms-document"
import { getCmsDocumentWorkflow } from "../../../../../../../workflows/cms/workflows/get-cms-document"
import { getCmsDocumentLocaleWorkflow } from "../../../../../../../workflows/cms/workflows/get-cms-document-locale"
import { updateCmsDocumentWorkflow } from "../../../../../../../workflows/cms/workflows/update-cms-document"
import { updateCmsDocumentLocaleWorkflow } from "../../../../../../../workflows/cms/workflows/update-cms-document-locale"
import { isTranslationBody } from "../../../../../../middlewares/utils/is-translation-body"
import type {
  AdminCmsDocumentTranslationsType,
  AdminGetCmsDocumentParamsType,
} from "./validators"

/**
 * Reads one document of the collection: its row, and its latest version apart. With a `locale` in the
 * query it reads that language instead: its translations, its latest version, and whether the store
 * answers it.
 *
 * @param req - The request, with the collection and the document's id in its params, and a language in
 * its query.
 * @param res - The response.
 * @throws `NOT_FOUND` for an unknown or deleted document, as a 404; `INVALID_DATA` for the base language,
 * a locale outside the store or a collection with no translatable field, as a 400.
 */
export const GET = async (
  req: AuthenticatedMedusaRequest<unknown, AdminGetCmsDocumentParamsType>,
  res: MedusaResponse
) => {
  const { collection, id } = req.params
  const { locale } = req.validatedQuery

  if (locale) {
    const { result } = await getCmsDocumentLocaleWorkflow(req.scope).run({
      input: { collection, id, locale },
    })

    res.json(result)

    return
  }

  const { result } = await getCmsDocumentWorkflow(req.scope).run({
    input: { collection, id },
  })

  res.json(result)
}

/**
 * Saves the columns in the body to a document of the collection as its latest version; a column left
 * out stays as it was. A draft's row is written too; a published document's row waits for a publish.
 * A body with `mostra_locale` saves that language's translations instead: a draft of the language, or
 * the live translations in a collection without drafts.
 *
 * @param req - The request, with the collection and the document's id in its params and the changed
 * columns, with `mostra_base_version`, as its body, or a language's `mostra_locale`,
 * `mostra_translations` and `mostra_base_version`.
 * @param res - The response.
 * @throws `NOT_FOUND` for an unknown or deleted document, as a 404; `INVALID_DATA` for a body or a
 * resulting document that does not fit the collection, as a 400; and `DUPLICATE_ERROR` for a unique
 * value another document holds, as a 422; `NOT_ALLOWED` for a `mostra_base_version` that is no longer the
 * latest, as a 400. A language's save answers `INVALID_DATA` for the base language, a locale outside the
 * store and translations that do not fit the document, as a 400.
 */
export const POST = async (
  req: AuthenticatedMedusaRequest<Record<string, unknown>>,
  res: MedusaResponse
) => {
  if (isTranslationBody(req)) {
    // The route takes two bodies, and the middleware checked this one as a language's save.
    const body = req.validatedBody as AdminCmsDocumentTranslationsType
    const { result } = await updateCmsDocumentLocaleWorkflow(req.scope).run({
      input: {
        collection: req.params.collection,
        id: req.params.id,
        actor_id: req.auth_context.actor_id,
        locale: body.mostra_locale,
        translations: body.mostra_translations,
        base_version: body.mostra_base_version,
      },
    })

    res.json(result)

    return
  }

  const { mostra_base_version: baseVersion, ...document } = req.body
  const { result } = await updateCmsDocumentWorkflow(req.scope).run({
    input: {
      collection: req.params.collection,
      id: req.params.id,
      actor_id: req.auth_context.actor_id,
      document,
      base_version: baseVersion as number | null | undefined,
    },
  })

  res.json(result)
}

/**
 * Deletes a document of the collection, published or not.
 *
 * @param req - The request, with the collection and the document's id in its params.
 * @param res - The response.
 * @throws `NOT_FOUND` for an unknown or deleted document, as a 404.
 */
export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await deleteCmsDocumentWorkflow(req.scope).run({
    input: { collection: req.params.collection, id: req.params.id },
  })

  res.json({ id: result, object: "cms_document", deleted: true })
}
