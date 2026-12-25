import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createHook,
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { prepareCmsCacheTagsStep } from "../steps/prepare-cms-cache-tags"
import { deleteCmsDocumentContentStep } from "../steps/delete-cms-document-content"
import { deleteCmsVersionsStep } from "../steps/delete-cms-versions"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { prepareCmsDeleteStep } from "../steps/prepare-cms-delete"
import { validateCmsSingletonStep } from "../steps/validate-cms-singleton"
import { DocumentEvents } from "../../../lib/document"
import { deleteCmsRowTranslationsWorkflow } from "./delete-cms-row-translations"
import { SingletonOperation } from "../constants/singleton-operation"

export type DeleteCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
}

/**
 * Deletes a document of a collection, published or not, and returns its id.
 *
 * Step order:
 *   1. validateCmsSingletonStep - refuses the delete in a singleton
 *   2. getCmsDocumentStep - reads the live document with its areas, or throws `NOT_FOUND`
 *   3. listCmsVersionsStep - reads its versions of every stream, in one parallelize() with step 2
 *   4. prepareCmsDeleteStep - decides the soft delete of its row
 *   5. the `validate` hook - a host's handler, given the input, the collection and the stored document,
 *      refuses the delete by throwing; a no-op without one
 *   6. deleteCmsDocumentContentStep - soft-deletes it, its areas and blocks with it, and returns the ids of
 *      every row it read live before, a block of an area the config no longer has included
 *   7. prepareCmsCacheTagsStep -> deleteCmsCacheStep, which clears the cached store reads the write
 *      changes, the collection's lists among them
 *   8. deleteCmsRowTranslationsWorkflow - deletes the translations of those rows, in every language
 *   9. deleteCmsVersionsStep - soft-deletes its versions
 *   10. emitEventStep - `cms.document.deleted` with the collection and the id
 *
 * deleteCmsDocumentContentStep restores the document during compensation, keeping deleted what was not
 * live before, the translations' workflow the translations, and deleteCmsVersionsStep its versions.
 */
export const deleteCmsDocumentWorkflow = createWorkflow(
  "delete-cms-document",
  (input: DeleteCmsDocumentWorkflowInput) => {
    validateCmsSingletonStep({
      collection: input.collection,
      operation: SingletonOperation.DELETE,
    })

    const [stored, versionPage] = parallelize(
      getCmsDocumentStep(input),
      listCmsVersionsStep({
        collection: input.collection,
        document_id: input.id,
        every_locale: true,
      })
    )
    const write = prepareCmsDeleteStep({
      collection: input.collection,
      id: input.id,
    })

    const validate = createHook("validate", {
      input,
      collection: input.collection,
      document: stored,
    })

    const removedRowIds = deleteCmsDocumentContentStep({
      collection: input.collection,
      id: input.id,
      delete: write.delete,
    })
    const cacheTags = prepareCmsCacheTagsStep({
      collection: input.collection,
      write,
    })
    deleteCmsCacheStep({ tags: cacheTags })
    deleteCmsRowTranslationsWorkflow.runAsStep({
      input: transform({ removedRowIds }, ({ removedRowIds }) => ({
        reference_ids: removedRowIds,
      })),
    })
    deleteCmsVersionsStep({
      ids: transform({ versionPage }, ({ versionPage }) =>
        versionPage.versions.map(({ id }) => id)
      ),
    })
    emitEventStep({
      eventName: DocumentEvents.DOCUMENT_DELETED,
      data: { collection: input.collection, id: input.id },
    })

    return new WorkflowResponse(input.id, { hooks: [validate] })
  }
)
