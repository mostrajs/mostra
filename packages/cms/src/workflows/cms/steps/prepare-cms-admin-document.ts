import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { buildDocumentRead, type MediaRecords } from "../../../lib/document"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { AdminDocumentRead } from "../types/admin-document"
import { buildAdminReadWithMedia } from "../utils/build-admin-read-with-media"

export type PrepareCmsAdminDocumentInput = {
  /** The collection's slug. */
  collection: string
  /** The document's row and latest version, as stored. */
  read: AdminDocumentRead
  /** The media records the row and the version name, as `list-cms-document-media` read them. */
  media_read: MediaRecords
}

/**
 * Turns a document's row and latest version into what the Admin reads, through `buildAdminReadWithMedia`: the
 * media records in place of their values, and each `richtext` value as its document.
 *
 * It is a step and no `transform()`, as the functions of a rich text editor are in the registry, and Medusa
 * drops functions from the data of a `transform()`.
 */
export const prepareCmsAdminDocumentStep = createStep(
  "prepare-cms-admin-document",
  async (input: PrepareCmsAdminDocumentInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const documentRead = buildDocumentRead(
      registry,
      collection,
      input.media_read
    )
    const adminDocumentRead = buildAdminReadWithMedia(input.read, documentRead)

    return new StepResponse<AdminDocumentRead>(adminDocumentRead)
  }
)
