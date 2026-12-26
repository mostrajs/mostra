import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createHook,
  createWorkflow,
  parallelize,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { prepareCmsCacheTagsStep } from "../steps/prepare-cms-cache-tags"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { prepareCmsUnpublishStep } from "../steps/prepare-cms-unpublish"
import { updateCmsDocumentContentStep } from "../steps/update-cms-document-content"
import { validateCmsUnpublishStep } from "../steps/validate-cms-unpublish"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { prepareCmsAdminDocumentStep } from "../steps/prepare-cms-admin-document"
import { buildAdminDocumentRead } from "../utils/build-admin-document-read"
import { listAdminReadDocuments } from "../utils/list-admin-read-documents"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { DocumentEvents, DocumentUpdateAction } from "../../../lib/document"
import { DocumentStatus } from "../../../lib/collection"

export type UnpublishCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who unpublishes it. */
  actor_id: string
}

/**
 * Turns a published document back into a draft, records that in its history, and returns the document
 * and the new version.
 *
 * The new version takes the latest version's content, so a draft waiting to be published stays what
 * the Admin edits; a document without versions takes the document as read after the write.
 *
 * It reads and records only the versions of the base stream, whose `locale` is `null`. A language's
 * versions stay as they are.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. getCmsDocumentStep - reads the stored row without its areas, or throws `NOT_FOUND`
 *   3. findCmsLatestVersionStep - reads the latest version with its snapshot, in one parallelize() with
 *      step 2
 *   4. validateCmsUnpublishStep - refuses a document that is not published
 *   5. prepareCmsUnpublishStep - decides the update of its status, `mostra_published_at` cleared
 *   6. the `validate` hook - a host's handler, given the input, the collection and the stored row
 *      without its areas, refuses the unpublish by throwing; a no-op without one
 *   7. updateCmsDocumentContentStep - writes it
 *   8. prepareCmsCacheTagsStep -> deleteCmsCacheStep, which clears the cached store reads the write
 *      changes, the collection's lists among them
 *   9. getCmsDocumentStep - reads the document back with its areas
 *   10. createCmsDocumentVersionWorkflow - records a draft version, an `unpublish`
 *   11. emitEventStep - `cms.document.updated` with the collection, the id, `unpublish` and `draft`
 *   12. listCmsDocumentMediaStep - reads the media records of the answer
 *   13. prepareCmsAdminDocumentStep - puts the records and the rich text documents in place of their values
 *
 * updateCmsDocumentContentStep writes the stored status back during compensation, and the version
 * workflow removes its version.
 */
export const unpublishCmsDocumentWorkflow = createWorkflow(
  "unpublish-cms-document",
  (input: UnpublishCmsDocumentWorkflowInput) => {
    validateCmsDraftsStep({ collection: input.collection })

    const [stored, latestVersion] = parallelize(
      getCmsDocumentStep({
        collection: input.collection,
        id: input.id,
        with_areas: false,
      }),
      findCmsLatestVersionStep({
        collection: input.collection,
        document_id: input.id,
        locale: null,
        with_snapshot: true,
      })
    )

    validateCmsUnpublishStep({ stored })

    const write = prepareCmsUnpublishStep({
      collection: input.collection,
      id: input.id,
    })

    const validate = createHook("validate", {
      input,
      collection: input.collection,
      document: stored,
    })

    updateCmsDocumentContentStep({
      collection: input.collection,
      update: write.update,
      stored,
    })
    const cacheTags = prepareCmsCacheTagsStep({
      collection: input.collection,
      write,
    })
    deleteCmsCacheStep({ tags: cacheTags })

    const unpublishedRow = getCmsDocumentStep({
      collection: input.collection,
      id: input.id,
    }).config({ name: "get-cms-unpublished-document" })
    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform(
        { input, unpublishedRow, latestVersion },
        ({ input, unpublishedRow, latestVersion }) => ({
          collection: input.collection,
          document_id: input.id,
          locale: null,
          document: latestVersion?.snapshot ?? unpublishedRow,
          previous: latestVersion?.snapshot ?? unpublishedRow,
          status: DocumentStatus.DRAFT,
          change_type: DocumentUpdateAction.UNPUBLISH as const,
          actor_id: input.actor_id,
        })
      ),
    })

    emitEventStep({
      eventName: DocumentEvents.DOCUMENT_UPDATED,
      data: {
        collection: input.collection,
        id: input.id,
        action: DocumentUpdateAction.UNPUBLISH,
        status: DocumentStatus.DRAFT,
      },
    })

    const read = transform(
      { unpublishedRow, version },
      ({ unpublishedRow, version }) =>
        buildAdminDocumentRead(unpublishedRow, version)
    )

    const readMedia = listCmsDocumentMediaStep({
      collection: input.collection,
      documents: transform({ read }, ({ read }) =>
        listAdminReadDocuments(read)
      ),
    }).config({ name: "list-cms-read-media" })
    const adminDocumentRead = prepareCmsAdminDocumentStep({
      collection: input.collection,
      read,
      media_read: readMedia,
    })

    return new WorkflowResponse(adminDocumentRead, { hooks: [validate] })
  }
)
