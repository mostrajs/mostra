import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildDocumentRead,
  buildReadDocument,
  buildStoreDocument,
  buildStoreSelection,
  listDocumentBlocks,
  type MediaRecords,
} from "../../../lib/document"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { StoreQuery } from "../../../lib/collection"
import type { StoreDocument } from "../types/store-document"

export type PrepareCmsStoreDocumentsInput = {
  /** The collection's slug, for the log. */
  collection: string
  /** The published documents, as `get-cms-document` or `list-cms-documents` reads them. */
  documents: Record<string, unknown>[]
  /** The media records the documents name, as `list-cms-document-media` read them. */
  media_read: MediaRecords
  /** The store route whose default fields apply when `fields` is left out: a list or one document. */
  route: keyof StoreQuery
  /** The fields Medusa resolved for the request; the route's defaults when left out. */
  fields?: string[]
}

/**
 * Turns published documents into what the store answers, through `buildStoreDocument`: the columns,
 * areas, block types and block fields `fields` select, or the route's defaults, and the related documents
 * of each relation they select, with media records and rich text documents in place of their values. So a
 * project that runs a store workflow without `fields` gets what the API answers without them.
 *
 * A block of a type its area no longer allows is left out of the answer, and logged once per document at
 * `warn` with the ids it left out, so a config change that hides content shows in the logs.
 */
export const prepareCmsStoreDocumentsStep = createStep(
  "prepare-cms-store-documents",
  async (input: PrepareCmsStoreDocumentsInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const { defaults = [] } = collection.storeQuery[input.route].config
    const fields = input.fields ?? defaults.map(String)
    const selection = buildStoreSelection(registry, collection, fields)
    const documentRead = buildDocumentRead(
      registry,
      collection,
      input.media_read
    )

    for (const document of input.documents) {
      const disallowedBlocks = listDocumentBlocks(
        documentRead.placement,
        document
      ).filter(({ block }) => block.mostra_allowed === false)

      if (disallowedBlocks.length) {
        const disallowedBlockIdsText = disallowedBlocks
          .map(({ block }) => block.id)
          .join(", ")

        logger.warn(
          `${LOG_PREFIX} Document "${document.id}" of "${input.collection}" holds blocks of types its areas no longer allow, left out of the store: ${disallowedBlockIdsText}`
        )
      }
    }

    const storeDocuments = input.documents.map((document) => {
      const readDocument = buildReadDocument(document, documentRead)

      return buildStoreDocument(readDocument, selection) as StoreDocument
    })

    return new StepResponse<StoreDocument[]>(storeDocuments)
  }
)
