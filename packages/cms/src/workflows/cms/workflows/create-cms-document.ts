import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createHook,
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { prepareCmsCacheTagsStep } from "../steps/prepare-cms-cache-tags"
import { createCmsDocumentContentStep } from "../steps/create-cms-document-content"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { listCmsDocumentsStep } from "../steps/list-cms-documents"
import { listCmsTakenValuesStep } from "../steps/list-cms-taken-values"
import { prepareCmsDocumentInputStep } from "../steps/prepare-cms-document-input"
import { prepareCmsWriteStep } from "../steps/prepare-cms-write"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { prepareCmsAdminDocumentStep } from "../steps/prepare-cms-admin-document"
import { listCmsRelatedDocumentsStep } from "../steps/list-cms-related-documents"
import { validateCmsDocumentStep } from "../steps/validate-cms-document"
import { validateCmsSingletonStep } from "../steps/validate-cms-singleton"
import { buildAdminDocumentRead } from "../utils/build-admin-document-read"
import { listAdminReadDocuments } from "../utils/list-admin-read-documents"
import { buildPreparedContent } from "../utils/build-prepared-content"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import {
  type DocumentCreatedEventData,
  DocumentEvents,
  DocumentUpdateAction,
} from "../../../lib/document"
import { prepareSaveMode } from "../utils/prepare-save-mode"
import { pickCreatedDocumentId } from "../utils/pick-created-document-id"
import { DocumentStatus } from "../../../lib/collection"
import { SingletonOperation } from "../constants/singleton-operation"

export type CreateCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The admin user who creates the document. */
  actor_id: string
  /** The document's columns, as the editor sent them. One left out gets its default from the config. */
  document: Record<string, unknown>
}

/**
 * Creates a document of a collection from its own columns and its areas, records it as its first version,
 * and returns the document as read back, with its blocks' ids, and the version. The document is a draft;
 * in a collection without drafts it is published at once, checked as a publish, and has no version.
 *
 * Step order:
 *   1. getCmsCollectionStep - reads whether the collection has drafts and whether it is a singleton
 *   2. when("validate-cms-singleton-create"), in a singleton: listCmsDocumentsStep, which reads one live
 *      document from the database -> validateCmsSingletonStep, which refuses a create in a singleton
 *      that holds its document
 *   3. listCmsTakenValuesStep - reads the unique values live documents already hold
 *   4. prepareCmsDocumentInputStep - adds the defaults of the fields left out, fills empty slugs with a
 *      free value, stamps the authorship
 *   5. listCmsDocumentMediaStep - reads the media records the submitted values name
 *   6. listCmsRelatedDocumentsStep - reads the live documents the submitted relationships name, in one
 *      parallelize() with step 5
 *   7. validateCmsDocumentStep - checks the body, its areas included, in the mode of `prepareSaveMode`,
 *      as the step's JSDoc describes
 *   8. prepareCmsWriteStep - generates the ids and decides the create calls, `published` without drafts
 *   9. the `validate` hook - a host's handler, given the input, the collection and `document: null`,
 *      refuses the create by throwing; a no-op without one
 *   10. createCmsDocumentContentStep - writes the document, its area rows and its blocks
 *   11. prepareCmsCacheTagsStep -> deleteCmsCacheStep, which clears the cached store reads the write
 *       changes, the collection's lists among them
 *   12. getCmsDocumentStep - reads the document back with its areas
 *   13. when("record-cms-first-version"), with drafts: createCmsDocumentVersionWorkflow - records
 *       version 1, a `save`
 *   14. emitEventStep - `cms.document.created` with the collection, the id and the status
 *   15. listCmsDocumentMediaStep - reads the media records of the answer
 *   16. prepareCmsAdminDocumentStep - puts the records and the rich text documents in place of their values
 *
 * A new document has nothing to update or delete, so the update and delete steps of a save do not run.
 * createCmsDocumentContentStep deletes the rows it created during compensation, and the version
 * workflow removes its version.
 */
export const createCmsDocumentWorkflow = createWorkflow(
  "create-cms-document",
  (input: CreateCmsDocumentWorkflowInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its body.
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      actor_id: input.actor_id,
    }))
    const body = transform({ input }, ({ input }) => input.document)
    const submittedFields = transform({ body }, ({ body }) => Object.keys(body))
    const collectionFlags = getCmsCollectionStep({
      collection: request.collection,
    })

    when(
      "validate-cms-singleton-create",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.singleton
    ).then(() => {
      const existing = listCmsDocumentsStep({
        collection: request.collection,
        limit: 1,
        offset: 0,
      })

      validateCmsSingletonStep({
        collection: request.collection,
        operation: SingletonOperation.CREATE,
        count: existing.count,
      })
    })

    const takenValues = listCmsTakenValuesStep({
      collection: request.collection,
      document: body,
    })
    const prepared = prepareCmsDocumentInputStep({
      collection: request.collection,
      actor_id: request.actor_id,
      document: body,
      taken_values: takenValues,
    })

    const [mediaRead, related] = parallelize(
      listCmsDocumentMediaStep({
        collection: request.collection,
        documents: transform({ prepared }, ({ prepared }) => [
          buildPreparedContent(prepared),
        ]),
      }),
      listCmsRelatedDocumentsStep({
        collection: request.collection,
        document: prepared.field_values,
      })
    )

    validateCmsDocumentStep({
      collection: request.collection,
      document: prepared.field_values,
      areas: prepared.areas,
      submitted_fields: submittedFields,
      filled_slugs: prepared.filled_slugs,
      taken_values: takenValues,
      mode: transform({ collectionFlags }, ({ collectionFlags }) =>
        prepareSaveMode(collectionFlags.drafts)
      ),
      media_read: mediaRead,
      related,
    })

    const write = prepareCmsWriteStep({
      collection: request.collection,
      document: prepared,
    })

    const validate = createHook("validate", {
      input,
      collection: request.collection,
      document: null,
    })

    createCmsDocumentContentStep({
      collection: request.collection,
      create: write.create,
    })
    const cacheTags = prepareCmsCacheTagsStep({
      collection: request.collection,
      write,
    })
    deleteCmsCacheStep({ tags: cacheTags })

    const document = getCmsDocumentStep({
      collection: request.collection,
      id: transform({ write }, ({ write }) => pickCreatedDocumentId(write)),
    }).config({ name: "get-cms-created-document" })
    const version = when(
      "record-cms-first-version",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() =>
      createCmsDocumentVersionWorkflow.runAsStep({
        input: transform({ request, document }, ({ request, document }) => ({
          collection: request.collection,
          document_id: document.id,
          locale: null,
          document,
          previous: null,
          status: DocumentStatus.DRAFT,
          change_type: DocumentUpdateAction.SAVE as const,
          actor_id: request.actor_id,
        })),
      })
    )

    emitEventStep({
      eventName: DocumentEvents.DOCUMENT_CREATED,
      data: transform(
        { request, document },
        ({ request, document }): DocumentCreatedEventData => ({
          collection: request.collection,
          id: document.id,
          status: document.mostra_status,
        })
      ),
    })

    const read = transform({ document, version }, ({ document, version }) =>
      buildAdminDocumentRead(document, version)
    )

    const readMedia = listCmsDocumentMediaStep({
      collection: request.collection,
      documents: transform({ read }, ({ read }) =>
        listAdminReadDocuments(read)
      ),
    }).config({ name: "list-cms-read-media" })
    const adminDocumentRead = prepareCmsAdminDocumentStep({
      collection: request.collection,
      read,
      media_read: readMedia,
    })

    return new WorkflowResponse(adminDocumentRead, { hooks: [validate] })
  }
)
