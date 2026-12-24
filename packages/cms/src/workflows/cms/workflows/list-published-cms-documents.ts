import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { listCmsDocumentsStep } from "../steps/list-cms-documents"
import { prepareCmsStoreDocumentsStep } from "../steps/prepare-cms-store-documents"
import { DocumentStatus } from "../../../lib/collection"

export type ListPublishedCmsDocumentsWorkflowInput = {
  /** The collection's slug. */
  collection: string
  limit: number
  offset: number
  /** A public scalar column, with `-` in front for descending; the newest published first by default. */
  order?: string
  /**
   * The fields to answer, with Medusa's syntax already resolved, as `req.queryConfig.fields` holds them;
   * the collection's defaults for a list when left out.
   */
  fields?: string[]
  /**
   * Values of the collection's filterable fields, as `req.filterableFields` holds them: a boolean, or one
   * value or a list, of which a document must hold any, `{ featured: true, tag_ids: ["tag_1", "tag_2"] }`.
   * Each becomes its field's operator, as the store's list route has it. An object, an operator of the
   * project's own or a date's `{ $gte }`, passes to Query as it is. `$and` and `$or` take a list of such
   * filters.
   */
  filters?: Record<string, unknown>
  /**
   * Read through the Caching Module; `true` by default. A cached read is current after every write of
   * the CMS, which clears it; `false` reads the database.
   */
  cache?: boolean
  /**
   * The language to answer in, such as the store's `req.locale`: the translations in it replace the base
   * values of the document, its blocks and its related documents, field by field. A field with no
   * translation, or an empty one, keeps its base value. Spelled in any case, as Medusa normalizes it.
   */
  locale?: string
}

/** The newest published first. */
const STORE_ORDER = "-mostra_published_at"

/**
 * Lists one page of a collection's published documents as the store answers them, of the fields
 * selected or the collection's defaults, without their areas unless `fields` names one, with the total
 * count. The store's list route runs it, and a project may run it in its own code to get
 * the same answer.
 *
 * Step order:
 *   1. listCmsDocumentsStep - reads the page of published documents matching `filters`, in `order`,
 *      newest published first by default, only what `fields` selects when given, through the cache
 *      unless `cache` is `false`, in `locale`'s translations when given; refuses a page of more than 50 that reads areas
 *   2. listCmsDocumentMediaStep - reads the media records their fields name
 *   3. prepareCmsStoreDocumentsStep - turns them into the store's documents
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const listPublishedCmsDocumentsWorkflow = createWorkflow(
  "list-published-cms-documents",
  (input: ListPublishedCmsDocumentsWorkflowInput) => {
    const readOptions = transform({ input }, ({ input }) => ({
      collection: input.collection,
      status: DocumentStatus.PUBLISHED,
      order: input.order ?? STORE_ORDER,
      fields: input.fields,
      filters: input.filters,
      limit: input.limit,
      offset: input.offset,
      cache: input.cache !== false,
      locale: input.locale,
    }))
    const page = listCmsDocumentsStep(readOptions)
    // Picked once, as each field read of the page in the composition copies the whole page.
    const pageDocuments = transform({ page }, ({ page }) => page.documents)
    const mediaRead = listCmsDocumentMediaStep({
      collection: input.collection,
      documents: pageDocuments,
    })
    const documents = prepareCmsStoreDocumentsStep({
      collection: input.collection,
      documents: pageDocuments,
      media_read: mediaRead,
      route: "list",
      fields: input.fields,
    })
    const documentPage = transform(
      { documents, page },
      ({ documents, page }) => ({
        documents,
        count: page.count,
      })
    )

    return new WorkflowResponse(documentPage)
  }
)
