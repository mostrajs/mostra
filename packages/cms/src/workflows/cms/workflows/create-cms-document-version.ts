import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { CmsVersionChangeType } from "../../../modules/cms/types/version-change-type"
import { createCmsVersionStep } from "../steps/create-cms-version"
import { deleteCmsVersionsStep } from "../steps/delete-cms-versions"
import { getCmsVersionLimitStep } from "../steps/get-cms-version-limit"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { prepareCmsOldVersionsStep } from "../steps/prepare-cms-old-versions"
import { prepareCmsVersionSnapshotStep } from "../steps/prepare-cms-version-snapshot"

export type CreateCmsDocumentVersionInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The version's stream: `null` for the base values and the layout of blocks, or a language's code. */
  locale: string | null
  /** The document the version records, whole: its row, or a body over what was stored. */
  document: Record<string, unknown>
  /** What it is compared with for its changed fields: the latest snapshot, or the stored row. */
  previous: Record<string, unknown> | null
  status: "draft" | "published"
  change_type: CmsVersionChangeType
  /** The admin user who made the change. */
  actor_id: string
  /** With a restore, the number of the version brought back. */
  restored_from?: number | null
}

/**
 * Records a version of a document as the latest of its stream, then keeps the stream within the version
 * limit, and returns the version with its snapshot. Other workflows run it as a step after their own
 * writes. The base stream and each language's stream have their own numbers and their own limit.
 *
 * A version's number counts the deleted versions of its stream too, so a stream never holds more live
 * versions than the number of its newest. While that number is within the limit, nothing is read or
 * deleted.
 *
 * Step order:
 *   1. prepareCmsVersionSnapshotStep - the snapshot of the document and the fields it changed
 *   2. getCmsVersionLimitStep - reads the version limit, in one parallelize() with step 1
 *   3. createCmsVersionStep - records it as the latest version of its stream
 *   4. when("prune-cms-old-versions"), with a version numbered over the limit: listCmsVersionsStep, which
 *      reads every version of the stream -> prepareCmsOldVersionsStep, which picks those over the
 *      limit -> deleteCmsVersionsStep, which deletes them, the version standing if it fails
 *
 * createCmsVersionStep removes the version and gives `latest` back during compensation, and
 * deleteCmsVersionsStep restores what it deleted.
 */
export const createCmsDocumentVersionWorkflow = createWorkflow(
  "create-cms-document-version",
  (input: CreateCmsDocumentVersionInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its documents.
    const record = transform({ input }, ({ input }) => ({
      collection: input.collection,
      document_id: input.document_id,
      locale: input.locale,
      status: input.status,
      change_type: input.change_type,
      restored_from: input.restored_from ?? null,
      created_by: input.actor_id,
    }))
    const [prepared, limit] = parallelize(
      prepareCmsVersionSnapshotStep(input),
      getCmsVersionLimitStep()
    )
    const version = createCmsVersionStep(
      transform({ record, prepared }, ({ record, prepared }) => ({
        ...record,
        snapshot: prepared.snapshot,
        changed_fields: prepared.changed_fields,
      }))
    )

    when(
      "prune-cms-old-versions",
      { version, limit },
      ({ version, limit }) => version.version > limit
    ).then(() => {
      const all = listCmsVersionsStep({
        collection: record.collection,
        document_id: record.document_id,
        locale: record.locale,
      })
      const old = prepareCmsOldVersionsStep({ versions: all.versions, limit })

      deleteCmsVersionsStep({ ids: old }).config({
        name: "delete-cms-old-versions",
        continueOnPermanentFailure: true,
      })
    })

    return new WorkflowResponse(version)
  }
)
