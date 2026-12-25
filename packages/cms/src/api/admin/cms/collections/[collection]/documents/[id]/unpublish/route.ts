import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { unpublishCmsDocumentWorkflow } from "../../../../../../../../workflows/cms/workflows/unpublish-cms-document"
import { unpublishCmsDocumentLocaleWorkflow } from "../../../../../../../../workflows/cms/workflows/unpublish-cms-document-locale"
import type { AdminCmsDocumentStreamActionType } from "../validators"

/**
 * Turns a published document of the collection back into a draft. With `mostra_locale` it takes that
 * language off the store instead: its live translations are deleted, and a draft of the language keeps
 * them.
 *
 * @param req - The request, with the collection and the document's id in its params, and for a language
 * its `mostra_locale` and the `mostra_base_version` the editor's form showed as its body.
 * @param res - The response.
 * @throws `NOT_FOUND` for an unknown or deleted document, as a 404, and `NOT_ALLOWED` for a document
 * that is not published, as a 400. A language's unpublish answers `INVALID_DATA` for the base language
 * and a locale outside the store, and `NOT_ALLOWED` for a language with nothing live, a stale
 * `mostra_base_version` or a collection without drafts, each as a 400.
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
  }

  if (locale) {
    const { result } = await unpublishCmsDocumentLocaleWorkflow(req.scope).run({
      input: { ...input, locale, base_version: baseVersion },
    })

    res.json(result)

    return
  }

  const { result } = await unpublishCmsDocumentWorkflow(req.scope).run({
    input,
  })

  res.json(result)
}
