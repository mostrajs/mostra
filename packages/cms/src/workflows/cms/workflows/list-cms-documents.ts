import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  type ListCmsDocumentsInput,
  listCmsDocumentsStep,
} from "../steps/list-cms-documents"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { buildAdminListedDocument } from "../utils/build-admin-listed-document"
import { listPublishedDocumentIds } from "../utils/list-published-document-ids"
import { DocumentStatus } from "../../../lib/collection"

/**
 * Lists one page of a collection's documents for the Admin, with the total count, each marked when a
 * draft waits to be published and given the number of its newest published version.
 *
 * Only a published document has either, so the versions of the page's published documents alone are read.
 * The published read takes every published version of them and keeps the newest of each, as the
 * module has no read of one version per document.
 *
 * It reads only the versions of the base stream, whose `locale` is `null`.
 *
 * Step order:
 *   1. listCmsDocumentsStep - filters by `q` and `status`, orders and pages the documents
 *   2. when("list-cms-listed-versions"), with a published document on the page: listCmsVersionsStep -
 *      reads their latest versions, in one parallelize() with listCmsVersionsStep, which reads their
 *      published versions
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const listCmsDocumentsWorkflow = createWorkflow(
  "list-cms-documents",
  (input: ListCmsDocumentsInput) => {
    const page = listCmsDocumentsStep(input)
    const publishedIds = transform({ page }, ({ page }) =>
      listPublishedDocumentIds(page.documents)
    )
    const versions = when(
      "list-cms-listed-versions",
      { publishedIds },
      ({ publishedIds }) => publishedIds.length > 0
    ).then(() => {
      const [latestPage, publishedPage] = parallelize(
        listCmsVersionsStep({
          collection: input.collection,
          document_id: publishedIds,
          locale: null,
          latest: true,
        }),
        listCmsVersionsStep({
          collection: input.collection,
          document_id: publishedIds,
          locale: null,
          status: DocumentStatus.PUBLISHED,
        }).config({ name: "list-cms-published-versions" })
      )

      return { latestPage, publishedPage }
    })
    const documentPage = transform({ page, versions }, ({ page, versions }) => {
      const latestVersions = versions?.latestPage.versions ?? []
      const publishedVersions = versions?.publishedPage.versions ?? []

      return {
        ...page,
        documents: page.documents.map((document) =>
          buildAdminListedDocument(document, latestVersions, publishedVersions)
        ),
      }
    })

    return new WorkflowResponse(documentPage)
  }
)
