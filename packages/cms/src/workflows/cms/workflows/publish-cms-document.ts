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
import { createCmsDocumentContentStep } from "../steps/create-cms-document-content"
import { deleteCmsDocumentContentStep } from "../steps/delete-cms-document-content"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { listCmsTakenValuesStep } from "../steps/list-cms-taken-values"
import { prepareCmsPublishStep } from "../steps/prepare-cms-publish"
import { prepareCmsVersionSnapshotStep } from "../steps/prepare-cms-version-snapshot"
import { updateCmsDocumentContentStep } from "../steps/update-cms-document-content"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsDocumentStep } from "../steps/validate-cms-document"
import { validateCmsPublishStep } from "../steps/validate-cms-publish"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { prepareCmsAdminDocumentStep } from "../steps/prepare-cms-admin-document"
import { listCmsRelatedDocumentsStep } from "../steps/list-cms-related-documents"
import { buildAdminDocumentRead } from "../utils/build-admin-document-read"
import { listAdminReadDocuments } from "../utils/list-admin-read-documents"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { prepareCmsRemovedRowsStep } from "../steps/prepare-cms-removed-rows"
import { deleteCmsRowTranslationsWorkflow } from "./delete-cms-row-translations"
import {
  buildEditedDocument,
  DocumentEvents,
  DocumentUpdateAction,
  DocumentSchemaMode,
} from "../../../lib/document"
import { EMPTY_SNAPSHOT } from "../constants/empty-snapshot"
import { DocumentStatus } from "../../../lib/collection"

export type PublishCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who publishes it. */
  actor_id: string
  /** The number of the version the editor's form showed; `null` for a document without versions. */
  base_version?: number | null
}

/**
 * Publishes a document's latest version, and returns the document and the published version.
 *
 * The latest version's content goes to the rows the store serves, checked as a publish: the fields a
 * publish needs, its areas, and the unique values against the other live documents. A block the draft
 * added is created, and one it removed is deleted. A document without versions publishes its row.
 *
 * The content goes through the current config first. So a draft recorded before a field or an area left the
 * config is published without it. A block whose type its area no longer allows passes only where it is stored.
 *
 * It reads and records only the versions of the base stream, whose `locale` is `null`. A language's
 * versions stay as they are.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. getCmsDocumentStep - reads the stored row, or throws `NOT_FOUND`
 *   3. findCmsLatestVersionStep - reads the latest version with its snapshot, in one parallelize() with
 *      step 2
 *   4. validateCmsBaseVersionStep - refuses a publish from a version that is no longer the latest
 *   5. validateCmsPublishStep - refuses a published document with nothing new to publish
 *   6. prepareCmsVersionSnapshotStep - filters the latest snapshot through the current config
 *   7. listCmsTakenValuesStep - reads the unique values other live documents hold
 *   8. listCmsRelatedDocumentsStep - reads the live documents the latest content's relationships name,
 *      in one parallelize() with step 7
 *   9. validateCmsDocumentStep - checks the latest content, its areas included, with the `publish` schema,
 *      and refuses a relationship naming no live document
 *   10. prepareCmsPublishStep - decides the write of the rows
 *   11. the `validate` hook - a host's handler, given the input, the collection and the stored row,
 *      refuses the publish by throwing; a no-op without one
 *   12. createCmsDocumentContentStep - creates the area rows and blocks the draft added
 *   13. updateCmsDocumentContentStep - updates the row and the kept blocks
 *   14. deleteCmsDocumentContentStep - deletes the blocks the draft removed
 *   15. prepareCmsCacheTagsStep -> deleteCmsCacheStep, which clears the cached store reads the write
 *       changes, the collection's lists among them
 *   16. getCmsDocumentStep - reads the published document back
 *   17. prepareCmsRemovedRowsStep - lists the blocks the publish removed
 *   18. deleteCmsRowTranslationsWorkflow - deletes their translations in every language
 *   19. createCmsDocumentVersionWorkflow - records it as a published version, a `publish`
 *   20. emitEventStep - `cms.document.updated` with the collection, the id, `publish` and `published`
 *   21. listCmsDocumentMediaStep - reads the media records of the answer
 *   22. prepareCmsAdminDocumentStep - puts the records and the rich text documents in place of their values
 *
 * The version is built from the rows as read, so a block added in a draft carries the id the write gave
 * it. On a failure, the write steps undo their calls, the translations' workflow restores the translations
 * it deleted, and the version workflow removes its version.
 */
export const publishCmsDocumentWorkflow = createWorkflow(
  "publish-cms-document",
  (input: PublishCmsDocumentWorkflowInput) => {
    validateCmsDraftsStep({ collection: input.collection })

    const [stored, latestVersion] = parallelize(
      getCmsDocumentStep({
        collection: input.collection,
        id: input.id,
      }),
      findCmsLatestVersionStep({
        collection: input.collection,
        document_id: input.id,
        locale: null,
        with_snapshot: true,
      })
    )

    // The checks read no snapshot, so they share one copy of the version without it.
    const latestStamp = transform({ latestVersion }, ({ latestVersion }) =>
      pickVersionStamp(latestVersion)
    )

    validateCmsBaseVersionStep({
      latest_version: latestStamp,
      base_version: input.base_version,
    })
    validateCmsPublishStep({ stored, latest_version: latestStamp })

    const { snapshot: content } = prepareCmsVersionSnapshotStep({
      collection: input.collection,
      document: transform(
        { latestVersion },
        ({ latestVersion }) => latestVersion?.snapshot ?? EMPTY_SNAPSHOT
      ),
    })
    const editedDocument = transform(
      { stored, content },
      ({ stored, content }) => buildEditedDocument(stored, content)
    )
    const [takenValues, related] = parallelize(
      listCmsTakenValuesStep({
        collection: input.collection,
        document: editedDocument,
        id: input.id,
      }),
      listCmsRelatedDocumentsStep({
        collection: input.collection,
        document: content,
      })
    )

    validateCmsDocumentStep({
      collection: input.collection,
      document: content,
      taken_values: takenValues,
      stored,
      mode: DocumentSchemaMode.PUBLISH,
      related,
    })

    const write = prepareCmsPublishStep({
      collection: input.collection,
      stored,
      content,
    })

    const validate = createHook("validate", {
      input,
      collection: input.collection,
      document: stored,
    })

    createCmsDocumentContentStep({
      collection: input.collection,
      create: write.create,
    })
    updateCmsDocumentContentStep({
      collection: input.collection,
      update: write.update,
      stored,
    })
    deleteCmsDocumentContentStep({
      collection: input.collection,
      id: input.id,
      delete: write.delete,
    })
    const cacheTags = prepareCmsCacheTagsStep({
      collection: input.collection,
      write,
    })
    deleteCmsCacheStep({ tags: cacheTags })

    const publishedRow = getCmsDocumentStep({
      collection: input.collection,
      id: input.id,
    }).config({ name: "get-cms-published-document" })

    const removedRowIds = prepareCmsRemovedRowsStep({
      collection: input.collection,
      before: stored,
      after: publishedRow,
    })

    deleteCmsRowTranslationsWorkflow.runAsStep({
      input: transform({ removedRowIds }, ({ removedRowIds }) => ({
        reference_ids: removedRowIds,
      })),
    })
    const version = createCmsDocumentVersionWorkflow.runAsStep({
      input: transform(
        { input, publishedRow, latestVersion, stored },
        ({ input, publishedRow, latestVersion, stored }) => ({
          collection: input.collection,
          document_id: input.id,
          locale: null,
          document: publishedRow,
          previous: latestVersion?.snapshot ?? stored,
          status: DocumentStatus.PUBLISHED,
          change_type: DocumentUpdateAction.PUBLISH as const,
          actor_id: input.actor_id,
        })
      ),
    })

    emitEventStep({
      eventName: DocumentEvents.DOCUMENT_UPDATED,
      data: {
        collection: input.collection,
        id: input.id,
        action: DocumentUpdateAction.PUBLISH,
        status: DocumentStatus.PUBLISHED,
      },
    })

    const read = transform(
      { publishedRow, version },
      ({ publishedRow, version }) =>
        buildAdminDocumentRead(publishedRow, version)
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
