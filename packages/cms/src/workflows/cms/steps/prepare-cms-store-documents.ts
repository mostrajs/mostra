import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { buildReadDocument } from "../../../lib/document/read-document/build-read-document"
import { buildStoreDocument } from "../../../lib/document/store/build-store-document"
import { buildStoreSelection } from "../../../lib/document/store/build-store-selection"
import { listDocumentBlocks } from "../../../lib/document/blocks/list-document-blocks"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type { StoreQuery } from "../../../lib/collection/types/store-query"
import type { MediaRead } from "../../../lib/document/types/media-read"
import type { StoreDocument } from "../types/store-document"

export type PrepareCmsStoreDocumentsInput = {
  /** The collection's slug, for the log. */
  collection: string
  /** The published documents, as `get-cms-document` or `list-cms-documents` reads them. */
  documents: Record<string, unknown>[]
  /** Where the documents hold media, rich text and blocks, and the records `list-cms-document-media` found. */
  media: MediaRead
  /** The store route whose default fields apply when `fields` is left out: a list or one document. */
  route: keyof StoreQuery
  /** The fields Medusa resolved for the request; the route's defaults when left out. */
  fields?: string[]
}

/**
 * Turns published documents into what the store answers, through `buildStoreDocument`: the columns,
 * areas, block types and block fields `fields` select, or the route's defaults, and the related documents
 * of each relation they select, with media records and rich text documents in place of their values. A project running a store workflow without `fields` so
 * gets what the API answers without them.
 *
 * A block of a type its area no longer allows is left out of the answer, and logged once per document at
 * `warn` with the ids it left out, so a config change that hides content shows in the logs.
 */
export const prepareCmsStoreDocumentsStep = createStep(
  "prepare-cms-store-documents",
  async (input: PrepareCmsStoreDocumentsInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const { collection } = getCollection(container, input.collection)
    const { defaults = [] } = collection.storeQuery[input.route].config
    const fields = input.fields ?? defaults.map(String)
    const selection = buildStoreSelection(
      getRegistry(container),
      collection,
      fields
    )

    for (const document of input.documents) {
      const disallowedBlocks = listDocumentBlocks(
        input.media.placement,
        document
      ).filter(({ block }) => block.mostra_allowed === false)

      if (disallowedBlocks.length) {
        const ids = disallowedBlocks.map(({ block }) => block.id).join(", ")

        logger.warn(
          `${LOG_PREFIX} Document "${document.id}" of "${input.collection}" holds blocks of types its areas no longer allow, left out of the store: ${ids}`
        )
      }
    }

    const storeDocuments = input.documents.map((document) => {
      const readDocument = buildReadDocument(document, input.media)

      return buildStoreDocument(readDocument, selection) as StoreDocument
    })

    return new StepResponse<StoreDocument[]>(storeDocuments)
  }
)
