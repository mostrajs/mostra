import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { prepareCmsAdminDocumentStep } from "../steps/prepare-cms-admin-document"
import { buildAdminDocumentRead } from "../utils/build-admin-document-read"
import { listAdminReadDocuments } from "../utils/list-admin-read-documents"

export type GetCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
}

/**
 * Reads one document of a collection for the Admin: its row, and its latest version apart. A collection
 * without drafts has no version to show: versions left from before drafts were turned off are not read
 * into the answer.
 *
 * It reads only the versions of the base stream, whose `locale` is `null`.
 *
 * Step order:
 *   1. getCmsCollectionStep - reads whether the collection has drafts
 *   2. getCmsDocumentStep - reads the live document, or throws `NOT_FOUND`, in one parallelize() with
 *      step 1
 *   3. when("get-cms-read-version"), with drafts: findCmsLatestVersionStep - reads its latest version with
 *      the snapshot, if it has one
 *   4. listCmsDocumentMediaStep - reads the media records the row and the snapshot name
 *   5. prepareCmsAdminDocumentStep - puts the records and the rich text documents in place of their values
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const getCmsDocumentWorkflow = createWorkflow(
  "get-cms-document",
  (input: GetCmsDocumentWorkflowInput) => {
    const [collectionFlags, document] = parallelize(
      getCmsCollectionStep({ collection: input.collection }),
      getCmsDocumentStep(input)
    )
    const latestVersion = when(
      "get-cms-read-version",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() =>
      findCmsLatestVersionStep({
        collection: input.collection,
        document_id: input.id,
        locale: null,
        with_snapshot: true,
      })
    )
    const read = transform(
      { document, latestVersion },
      ({ document, latestVersion }) =>
        buildAdminDocumentRead(document, latestVersion)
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

    return new WorkflowResponse(adminDocumentRead)
  }
)
