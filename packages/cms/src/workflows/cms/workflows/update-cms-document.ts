import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createHook,
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteCmsCacheStep } from "../steps/delete-cms-cache"
import { prepareCmsCacheTagsStep } from "../steps/prepare-cms-cache-tags"
import { createCmsDocumentContentStep } from "../steps/create-cms-document-content"
import { deleteCmsDocumentContentStep } from "../steps/delete-cms-document-content"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { listCmsTakenValuesStep } from "../steps/list-cms-taken-values"
import { prepareCmsDocumentInputStep } from "../steps/prepare-cms-document-input"
import { prepareCmsWriteStep } from "../steps/prepare-cms-write"
import { updateCmsDocumentContentStep } from "../steps/update-cms-document-content"
import { validateCmsBaseVersionStep } from "../steps/validate-cms-base-version"
import { validateCmsDocumentStep } from "../steps/validate-cms-document"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { prepareCmsAdminDocumentStep } from "../steps/prepare-cms-admin-document"
import { listCmsRelatedDocumentsStep } from "../steps/list-cms-related-documents"
import { buildAdminDocumentRead } from "../utils/build-admin-document-read"
import { listAdminReadDocuments } from "../utils/list-admin-read-documents"
import { buildPreparedContent } from "../utils/build-prepared-content"
import { createCmsDocumentVersionWorkflow } from "./create-cms-document-version"
import { prepareCmsRemovedRowsStep } from "../steps/prepare-cms-removed-rows"
import { deleteCmsRowTranslationsWorkflow } from "./delete-cms-row-translations"
import {
  buildEditedDocument,
  DocumentEvents,
  DocumentUpdateAction,
  type DocumentUpdatedEventData,
  isSavedToRow,
  DocumentSchemaMode,
} from "../../../lib/document"
import type { TakenValues } from "../types/taken-values"
import { pickVersionStamp } from "../utils/pick-version-stamp"
import { prepareSaveMode } from "../utils/prepare-save-mode"
import { DocumentStatus } from "../../../lib/collection"

export type UpdateCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** The admin user who edits the document. */
  actor_id: string
  /** The columns to change, as the editor sent them; a column left out stays as it was. */
  document: Record<string, unknown>
  /** The number of the version the editor's form showed; `null` for a document without versions. */
  base_version?: number | null
  /** What the version records: a `save` by default, or a `restore` of an older version. */
  change_type?: DocumentUpdateAction.SAVE | DocumentUpdateAction.RESTORE
  /** With a restore, the number of the version brought back. */
  restored_from?: number | null
}

/** The taken values a draft of a published document is checked against: none, as its publish checks them. */
const NO_TAKEN_VALUES: TakenValues = {}

/**
 * Saves the changes to a document's own columns and areas, records them as its latest version, and
 * returns the document and that version.
 *
 * A draft's rows are its working copy, so a save writes them, the areas the body holds included, and
 * records the version. A published document's row is what the store serves, so a save leaves it
 * untouched and records a draft version only, checked for its shape; the fields a publish needs and the
 * unique values are checked when it is published. In a collection without drafts a save writes the rows
 * of any document, checked as a publish and live at once, records no version and reads none: versions
 * left from before drafts were turned off stay stored and unread.
 *
 * A save checks the validation scopes `document` touches, each whole, over the stored values. So an empty
 * required field of another scope does not refuse it. With `validationScope: "document"` every save checks
 * the whole document. The config's defaults go to new blocks alone.
 *
 * It reads and records only the versions of the base stream, whose `locale` is `null`. A language's
 * versions stay as they are.
 *
 * Step order:
 *   1. getCmsCollectionStep - reads whether the collection has drafts
 *   2. getCmsDocumentStep - reads the stored row, or throws `NOT_FOUND`, in one parallelize() with step 1
 *   3. when("get-cms-base-version"), with drafts: findCmsLatestVersionStep - reads the latest version with
 *      its snapshot
 *   4. validateCmsBaseVersionStep - refuses a save from a version that is no longer the latest
 *   5. the `validate` hook - a host's handler, given the input, the collection and the stored row,
 *      refuses the save by throwing; a no-op without one. It runs before the branches, so the body it
 *      sees is not checked yet: a hook appears once in a workflow, and after the branches the rows are
 *      written
 *   6. when("write-cms-rows"), a draft, or any document without drafts:
 *      6a. listCmsTakenValuesStep - reads the unique values other documents hold
 *      6b. prepareCmsDocumentInputStep - fills the defaults and the slugs
 *      6c. listCmsDocumentMediaStep and listCmsRelatedDocumentsStep, in one parallelize() - read the
 *          media and the documents the body names
 *      6d. validateCmsDocumentStep - checks the body over the stored row, in the mode of
 *          `prepareSaveMode`
 *      6e. prepareCmsWriteStep, then createCmsDocumentContentStep, updateCmsDocumentContentStep and
 *          deleteCmsDocumentContentStep - write the rows
 *      6f. prepareCmsCacheTagsStep, then deleteCmsCacheStep - clear the cached store reads the write changes
 *      6g. getCmsDocumentStep - reads the document back with its blocks' ids
 *      6h. prepareCmsRemovedRowsStep, then deleteCmsRowTranslationsWorkflow - delete the translations
 *          of the blocks the write removed, in every language
 *   7. when("save-cms-published-draft"), a published document with drafts:
 *      7a. prepareCmsDocumentInputStep - fills the defaults over the latest version
 *      7b. listCmsDocumentMediaStep and listCmsRelatedDocumentsStep, in one parallelize()
 *      7c. validateCmsDocumentStep - checks the shape over the latest version, its areas included. The
 *          areas go to the draft version only, and the block rows wait for the publish
 *   8. when("record-cms-saved-version"), with drafts: createCmsDocumentVersionWorkflow - records the
 *      document as it is now, a `save`, or a `restore` when the restore workflow runs this one
 *   9. emitEventStep - `cms.document.updated` with the collection, the id, the action - `save`, or
 *      `restore` from the restore workflow; `publish` without drafts, as the save is live - and the
 *      row's status
 *   10. listCmsDocumentMediaStep - reads the media records of the answer
 *   11. prepareCmsAdminDocumentStep - puts the records and the rich text documents in place of their values
 *
 * During compensation createCmsDocumentContentStep deletes what it created, updateCmsDocumentContentStep
 * writes the stored values back, deleteCmsDocumentContentStep restores what it deleted, the translations'
 * workflow restores the translations it deleted, and the version workflow removes its version.
 */
export const updateCmsDocumentWorkflow = createWorkflow(
  "update-cms-document",
  (input: UpdateCmsDocumentWorkflowInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its body.
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      id: input.id,
      actor_id: input.actor_id,
      base_version: input.base_version,
      change_type: input.change_type ?? DocumentUpdateAction.SAVE,
      restored_from: input.restored_from ?? null,
    }))
    const body = transform({ input }, ({ input }) => input.document)
    const [collectionFlags, stored] = parallelize(
      getCmsCollectionStep({ collection: request.collection }),
      getCmsDocumentStep({ collection: request.collection, id: request.id })
    )
    const latestVersion = when(
      "get-cms-base-version",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() =>
      findCmsLatestVersionStep({
        collection: request.collection,
        document_id: request.id,
        locale: null,
        with_snapshot: true,
      })
    )

    validateCmsBaseVersionStep({
      latest_version: transform({ latestVersion }, ({ latestVersion }) =>
        pickVersionStamp(latestVersion)
      ),
      base_version: request.base_version,
    })

    const validate = createHook("validate", {
      input,
      collection: request.collection,
      document: stored,
    })

    const submittedFields = transform({ body }, ({ body }) => Object.keys(body))

    const savedRow = when(
      "write-cms-rows",
      { stored, collectionFlags },
      ({ stored, collectionFlags }) =>
        isSavedToRow(collectionFlags.drafts, stored)
    ).then(() => {
      // An empty slug is built from the source the document will have, sent or stored.
      const editedDocument = transform(
        { body, stored },
        ({ body, stored }) => ({
          ...stored,
          ...body,
        })
      )
      const takenValues = listCmsTakenValuesStep({
        collection: request.collection,
        document: editedDocument,
        id: request.id,
      })
      const prepared = prepareCmsDocumentInputStep({
        collection: request.collection,
        actor_id: request.actor_id,
        document: body,
        taken_values: takenValues,
        stored,
      })

      const [mediaRead, related] = parallelize(
        listCmsDocumentMediaStep({
          collection: request.collection,
          documents: transform({ prepared }, ({ prepared }) => [
            buildPreparedContent(prepared),
          ]),
        }).config({ name: "list-cms-saved-media" }),
        listCmsRelatedDocumentsStep({
          collection: request.collection,
          document: prepared.field_values,
        }).config({ name: "list-cms-saved-related-documents" })
      )

      validateCmsDocumentStep({
        collection: request.collection,
        document: prepared.field_values,
        areas: prepared.areas,
        submitted_fields: submittedFields,
        filled_slugs: prepared.filled_slugs,
        taken_values: takenValues,
        stored,
        mode: transform({ collectionFlags }, ({ collectionFlags }) =>
          prepareSaveMode(collectionFlags.drafts)
        ),
        media_read: mediaRead,
        related,
      })

      const write = prepareCmsWriteStep({
        collection: request.collection,
        document: prepared,
        stored,
      })
      createCmsDocumentContentStep({
        collection: request.collection,
        create: write.create,
      })
      updateCmsDocumentContentStep({
        collection: request.collection,
        update: write.update,
        stored,
      })
      deleteCmsDocumentContentStep({
        collection: request.collection,
        id: request.id,
        delete: write.delete,
      })
      const cacheTags = prepareCmsCacheTagsStep({
        collection: request.collection,
        write,
      })
      deleteCmsCacheStep({ tags: cacheTags })

      const saved = getCmsDocumentStep({
        collection: request.collection,
        id: request.id,
      }).config({ name: "get-cms-saved-document" })

      const removedRowIds = prepareCmsRemovedRowsStep({
        collection: request.collection,
        before: stored,
        after: saved,
      })

      deleteCmsRowTranslationsWorkflow.runAsStep({
        input: transform({ removedRowIds }, ({ removedRowIds }) => ({
          reference_ids: removedRowIds,
        })),
      })

      return saved
    })

    const savedDraft = when(
      "save-cms-published-draft",
      { stored, collectionFlags },
      ({ stored, collectionFlags }) =>
        !isSavedToRow(collectionFlags.drafts, stored)
    ).then(() => {
      // The draft builds on the latest version, which may hold changes the row does not show yet.
      const formDocument = transform(
        { stored, latestVersion },
        ({ stored, latestVersion }) =>
          buildEditedDocument(stored, latestVersion?.snapshot)
      )
      const prepared = prepareCmsDocumentInputStep({
        collection: request.collection,
        actor_id: request.actor_id,
        document: body,
        taken_values: NO_TAKEN_VALUES,
        stored: formDocument,
      }).config({ name: "prepare-cms-draft-input" })

      const [mediaRead, related] = parallelize(
        listCmsDocumentMediaStep({
          collection: request.collection,
          documents: transform({ prepared }, ({ prepared }) => [
            buildPreparedContent(prepared),
          ]),
        }).config({ name: "list-cms-draft-media" }),
        listCmsRelatedDocumentsStep({
          collection: request.collection,
          document: prepared.field_values,
        }).config({ name: "list-cms-draft-related-documents" })
      )

      validateCmsDocumentStep({
        collection: request.collection,
        document: prepared.field_values,
        areas: prepared.areas,
        submitted_fields: submittedFields,
        filled_slugs: prepared.filled_slugs,
        taken_values: NO_TAKEN_VALUES,
        stored: formDocument,
        mode: DocumentSchemaMode.SHAPE,
        media_read: mediaRead,
        related,
      }).config({ name: "validate-cms-draft" })

      return transform(
        { formDocument, prepared },
        ({ formDocument, prepared }) => ({
          ...formDocument,
          ...buildPreparedContent(prepared),
        })
      )
    })

    const version = when(
      "record-cms-saved-version",
      { collectionFlags },
      ({ collectionFlags }) => collectionFlags.drafts
    ).then(() =>
      createCmsDocumentVersionWorkflow.runAsStep({
        input: transform(
          { request, stored, latestVersion, savedRow, savedDraft },
          ({ request, stored, latestVersion, savedRow, savedDraft }) => ({
            collection: request.collection,
            document_id: request.id,
            locale: null,
            document: (savedRow ?? savedDraft) as Record<string, unknown>,
            previous: latestVersion?.snapshot ?? stored,
            status: DocumentStatus.DRAFT,
            change_type: request.change_type,
            restored_from: request.restored_from,
            actor_id: request.actor_id,
          })
        ),
      })
    )

    // A draft of a published document leaves the row as stored.
    const rowAfterSave = transform(
      { stored, savedRow },
      ({ stored, savedRow }) => savedRow ?? stored
    )

    emitEventStep({
      eventName: DocumentEvents.DOCUMENT_UPDATED,
      data: transform(
        { request, collectionFlags, rowAfterSave },
        ({
          request,
          collectionFlags,
          rowAfterSave,
        }): DocumentUpdatedEventData => ({
          collection: request.collection,
          id: request.id,
          action: collectionFlags.drafts
            ? request.change_type
            : DocumentUpdateAction.PUBLISH,
          status: rowAfterSave.mostra_status,
        })
      ),
    })

    const read = transform(
      { rowAfterSave, version },
      ({ rowAfterSave, version }) =>
        buildAdminDocumentRead(rowAfterSave, version)
    )

    const readMedia = listCmsDocumentMediaStep({
      collection: request.collection,
      documents: transform({ read }, ({ read }) =>
        listAdminReadDocuments(read)
      ),
    }).config({ name: "list-cms-read-media" })
    const adminDocumentRead = prepareCmsAdminDocumentStep({
      collection: request.collection,
      read,
      media_read: readMedia,
    })

    return new WorkflowResponse(adminDocumentRead, { hooks: [validate] })
  }
)
