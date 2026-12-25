import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { publishCmsDocumentWorkflow } from "../../../../../../../../workflows/cms/workflows/publish-cms-document"
import { publishCmsDocumentLocaleWorkflow } from "../../../../../../../../workflows/cms/workflows/publish-cms-document-locale"
import type { AdminCmsDocumentStreamActionType } from "../validators"

/**
 * Publishes the latest version of a document of the collection. With `mostra_locale` it publishes that
 * language's draft instead: the fields the draft changed go to the store, every other field keeps its live
 * translation.
 *
 * @param req - The request, with the collection and the document's id in its params, and the
 * `mostra_base_version` the editor's form showed, with a language's `mostra_locale`, as its body.
 * @param res - The response.
 * @throws `NOT_FOUND` for an unknown or deleted document, as a 404; `INVALID_DATA` with a line per
 * field the publish needs, `NOT_ALLOWED` for a document with nothing new to publish or a stale
 * `mostra_base_version`, each as a 400; `DUPLICATE_ERROR` for a unique value another document holds, as a 422.
 * A language's publish answers `INVALID_DATA` for the base language, a locale outside the store and a
 * translation that no longer fits, and `NOT_ALLOWED` for a language with no draft or a collection without
 * drafts, each as a 400.
 */
export const POST = async (
  req: AuthenticatedMedusaRequest<AdminCmsDocumentStreamActionType>,
  res: MedusaResponse
) => {
  const { mostra_locale: locale, mostra_base_version: baseVersion } =
    req.validatedBody
  const input = {
    collection: req.params.collection,
    id: req.params.id,
    actor_id: req.auth_context.actor_id,
    base_version: baseVersion,
  }

  if (locale) {
    const { result } = await publishCmsDocumentLocaleWorkflow(req.scope).run({
      input: { ...input, locale },
    })

    res.json(result)

    return
  }

  const { result } = await publishCmsDocumentWorkflow(req.scope).run({
    input,
  })

  res.json(result)
}
