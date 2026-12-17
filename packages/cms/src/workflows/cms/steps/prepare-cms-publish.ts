import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { prepareDocumentWrite } from "../../../lib/document/rows/prepare-document-write"
import { splitDocumentAreas } from "../../../lib/document/areas/split-document-areas"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { DocumentRow } from "../types/document"
import type { CmsVersionRecord } from "../types/version-record"

export type PrepareCmsPublishInput = {
  /** The collection's slug. */
  collection: string
  /** The document as stored, with its areas as `get-cms-document` reads them. */
  stored: DocumentRow
  /** Its latest version, with its snapshot, if it has one. */
  latest?: CmsVersionRecord
}

/**
 * Decides the calls that publish a document, through `prepareDocumentWrite`: an update of its row with
 * the latest version's fields, its status set to `published` and `mostra_published_at` to now, and its areas
 * written as the snapshot holds them, so a block added in a draft is created and one removed is
 * deleted. The editor stored on the row is kept.
 *
 * A document without versions publishes its row as it is. The time and the ids of new rows are taken
 * here, so a retry of the workflow writes the same ones.
 *
 * @throws `NOT_ALLOWED` for a published document whose latest version is published too: there is
 * nothing new to publish.
 */
export const prepareCmsPublishStep = createStep(
  "prepare-cms-publish",
  async (input: PrepareCmsPublishInput, { container }) => {
    const { collection } = getCollection(container, input.collection)

    if (
      input.stored.mostra_status === "published" &&
      input.latest?.status !== "draft"
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Document "${input.stored.id}" is already published`
      )
    }

    const snapshot = input.latest?.snapshot ?? {}
    const { values, areas } = splitDocumentAreas(collection, snapshot)
    const publishedValues = {
      ...values,
      mostra_status: "published",
      mostra_published_at: new Date(),
    }

    return new StepResponse<DocumentWrite>(
      prepareDocumentWrite(
        getRegistry(container),
        collection,
        input.stored.id,
        input.stored,
        { values: publishedValues, areas }
      )
    )
  }
)
