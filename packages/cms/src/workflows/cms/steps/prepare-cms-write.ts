import { generateEntityId } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { prepareDocumentWrite } from "../../../lib/document/rows/prepare-document-write"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { PreparedDocument } from "../types/prepared-document"

export type PrepareCmsWriteInput = {
  /** The collection's slug. */
  collection: string
  document: PreparedDocument
  /** The document as stored, when an existing one is edited; without it, the document is new. */
  stored?: Record<string, unknown>
}

/**
 * Decides the calls that write a document, through `prepareDocumentWrite`: with nothing stored the
 * document is created, otherwise it is updated. The write steps after it take the calls of their own
 * kind.
 *
 * A new document's id is generated here, with the model's prefix, so a retry of the workflow writes the same
 * id. Its status is left to the column's default, a draft. An edit updates the values the body holds,
 * `mostra_updated_by` and `updated_at`, and leaves every other column as stored. Medusa moves `updated_at`
 * only when another column of the row changes. A save of blocks alone by the same editor changes none, so the
 * edit sets it.
 *
 * In a collection without drafts every write is live: a new document, and a draft row left from before
 * drafts were turned off, are written `published` with `mostra_published_at` now, the time taken here so a
 * retry writes the same one. The status is added after the validation, whose schema refuses it in a
 * body.
 */
export const prepareCmsWriteStep = createStep(
  "prepare-cms-write",
  async (input: PrepareCmsWriteInput, { container }) => {
    const { collection } = getCollection(container, input.collection)
    const documentId = input.stored
      ? (input.stored.id as string)
      : generateEntityId(undefined, collection.idPrefix)
    const publishes =
      !collection.drafts && input.stored?.mostra_status !== "published"
    const now = new Date()
    const values = { ...input.document.values }

    if (input.stored) {
      values.updated_at = now
    }

    if (publishes) {
      values.mostra_status = "published"
      values.mostra_published_at = now
    }

    return new StepResponse<DocumentWrite>(
      prepareDocumentWrite(
        getRegistry(container),
        collection,
        documentId,
        input.stored,
        { ...input.document, values }
      )
    )
  }
)
