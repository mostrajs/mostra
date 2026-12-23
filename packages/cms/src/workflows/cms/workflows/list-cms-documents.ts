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
import { buildAdminListedDocument } from "../utils/build-admin-document"
import { listPublishedDocumentIds } from "../utils/list-published-document-ids"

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
    const result = listCmsDocumentsStep(input)
    const publishedIds = transform({ result }, ({ result }) =>
      listPublishedDocumentIds(result.documents)
    )
    const versions = when(
      "list-cms-listed-versions",
      { publishedIds },
      ({ publishedIds }) => publishedIds.length > 0
    ).then(() => {
      const [latest, published] = parallelize(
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
          status: "published",
        }).config({ name: "list-cms-published-versions" })
      )

      return { latest, published }
    })
    const page = transform({ result, versions }, ({ result, versions }) => {
      const latestVersions = versions?.latest.versions ?? []
      const publishedVersions = versions?.published.versions ?? []

      return {
        ...result,
        documents: result.documents.map((document) =>
          buildAdminListedDocument(document, latestVersions, publishedVersions)
        ),
      }
    })

    return new WorkflowResponse(page)
  }
)
