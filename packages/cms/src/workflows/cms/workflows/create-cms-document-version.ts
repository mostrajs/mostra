import {
  createWorkflow,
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
import type { PrepareCmsVersionSnapshotOutput } from "../types/version-snapshot"
import { buildTranslationSnapshot } from "../utils/build-translation-snapshot"
import type { DocumentStatus } from "../../../lib/collection"
import { buildDraftFields } from "../../../lib/document"

export type CreateCmsDocumentVersionWorkflowInput = {
  /** The collection's slug. */
  collection: string
  document_id: string
  /** The version's stream: `null` for the base values and the layout of blocks, or a language's code. */
  locale: string | null
  /** The document the version records, whole: its row, or a body over what was stored. */
  document: Record<string, unknown>
  /** What it is compared with for its changed fields: the latest snapshot, or the stored row. */
  previous: Record<string, unknown> | null
  status: DocumentStatus
  change_type: CmsVersionChangeType
  /** The admin user who made the change. */
  actor_id: string
  /** With a restore, the number of the version brought back. */
  restored_from?: number | null
  /**
   * In a language's stream, the `draft_fields` of the version the new one continues: left out, or empty,
   * when it starts a draft.
   */
  previous_draft_fields?: string[]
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
 * A language's version records its translations as they come, normalized by the caller, and names its
 * changed fields as `<row id>.<field>`. Its `draft_fields` add them to those of the version it continues,
 * and a published one has none, as has every version of the base stream.
 *
 * Step order:
 *   1. getCmsVersionLimitStep - reads the version limit
 *   2. when("prepare-cms-base-snapshot"), in the base stream: prepareCmsVersionSnapshotStep - the snapshot
 *      of the document and the fields it changed. In a language's stream, when("prepare-cms-locale-snapshot")
 *      builds them from the translations instead
 *   3. createCmsVersionStep - records it as the latest version of its stream
 *   4. when("prune-cms-old-versions"), with a version numbered over the limit: listCmsVersionsStep, which
 *      reads every version of the stream -> prepareCmsOldVersionsStep, which picks those over the
 *      limit -> deleteCmsVersionsStep, which deletes them, the version standing if it fails
 *
 * The limit is read before the snapshot, as the snapshot's step runs in a when(), which a parallelize()
 * does not take.
 *
 * createCmsVersionStep removes the version and gives `latest` back during compensation, and
 * deleteCmsVersionsStep restores what it deleted.
 */
export const createCmsDocumentVersionWorkflow = createWorkflow(
  "create-cms-document-version",
  (input: CreateCmsDocumentVersionWorkflowInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its documents.
    const record = transform({ input }, ({ input }) => ({
      collection: input.collection,
      document_id: input.document_id,
      locale: input.locale,
      status: input.status,
      change_type: input.change_type,
      restored_from: input.restored_from ?? null,
      created_by: input.actor_id,
      previous_draft_fields: input.previous_draft_fields ?? [],
    }))
    const limit = getCmsVersionLimitStep()
    const baseSnapshot = when(
      "prepare-cms-base-snapshot",
      { record },
      ({ record }) => record.locale === null
    ).then(() => prepareCmsVersionSnapshotStep(input))
    const localeSnapshot = when(
      "prepare-cms-locale-snapshot",
      { record },
      ({ record }) => record.locale !== null
    ).then(() =>
      transform({ input }, ({ input }) =>
        buildTranslationSnapshot(input.document, input.previous)
      )
    )
    // One of the two branches always runs, as a stream is the base or a language.
    const versionSnapshot = transform(
      { baseSnapshot, localeSnapshot },
      ({ baseSnapshot, localeSnapshot }) =>
        (baseSnapshot ?? localeSnapshot) as PrepareCmsVersionSnapshotOutput
    )
    const version = createCmsVersionStep(
      transform(
        { record, versionSnapshot },
        ({
          record: { previous_draft_fields, ...fields },
          versionSnapshot,
        }) => ({
          ...fields,
          snapshot: versionSnapshot.snapshot,
          changed_fields: versionSnapshot.changed_fields,
          draft_fields: buildDraftFields({
            locale: fields.locale,
            status: fields.status,
            previousDraftFields: previous_draft_fields,
            changedFields: versionSnapshot.changed_fields,
          }),
        })
      )
    )

    when(
      "prune-cms-old-versions",
      { version, limit },
      ({ version, limit }) => version.version > limit
    ).then(() => {
      const streamVersionPage = listCmsVersionsStep({
        collection: record.collection,
        document_id: record.document_id,
        locale: record.locale,
      })
      const oldVersionIds = prepareCmsOldVersionsStep({
        versions: streamVersionPage.versions,
        limit,
      })

      deleteCmsVersionsStep({ ids: oldVersionIds }).config({
        name: "delete-cms-old-versions",
        continueOnPermanentFailure: true,
      })
    })

    return new WorkflowResponse(version)
  }
)
