import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { findCmsLatestVersionStep } from "../steps/find-cms-latest-version"
import { getCmsCollectionStep } from "../steps/get-cms-collection"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { listCmsTakenValuesStep } from "../steps/list-cms-taken-values"
import { prepareCmsDocumentInputStep } from "../steps/prepare-cms-document-input"
import { listCmsDocumentMediaStep } from "../steps/list-cms-document-media"
import { listCmsRelatedDocumentsStep } from "../steps/list-cms-related-documents"
import { validateCmsDocumentStep } from "../steps/validate-cms-document"
import { buildPreparedContent } from "../utils/build-prepared-content"
import type { TakenValues } from "../types/taken-values"
import { buildEditedDocument, isSavedToRow } from "../../../lib/document"
import { prepareSaveMode } from "../utils/prepare-save-mode"

export type ValidateCmsDocumentWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The admin user who edits the document. */
  actor_id: string
  /** The document's columns, as the editor has them so far. */
  document: Record<string, unknown>
  /**
   * The document being edited. The columns are checked over its stored values, as a save checks them, and
   * its own unique values are not taken.
   */
  id?: string
}

/**
 * Checks a document as a save would, without writing it, and returns every problem, so the Admin can
 * show the server's rules - the fields' `serverValidation` schemas among them - while the editor types.
 *
 * With an `id`, the columns are checked over what the form edits. That is the stored row, or, with drafts,
 * the latest version's content over it, checked for its shape as the save of a draft is. The validation
 * scopes the columns touch are checked, each whole, and no other. A new document of a list and a collection
 * with `validationScope: "document"` are checked whole.
 *
 * It reads only the versions of the base stream, whose `locale` is `null`.
 *
 * Step order:
 *   1. getCmsCollectionStep - reads whether the collection has drafts
 *   2. when("get-cms-edited-document"), with an `id`: getCmsDocumentStep - reads the stored row with its
 *      areas, or throws `NOT_FOUND`
 *   3. when("get-cms-edited-version"), with an `id` and drafts: findCmsLatestVersionStep - reads the latest
 *      version with its snapshot
 *   4. when("check-cms-taken-values"), unless the `id` names a published document with drafts:
 *      listCmsTakenValuesStep - reads the unique values live documents already hold. The save of a published
 *      document's draft checks none, as its publish checks them
 *   5. prepareCmsDocumentInputStep - adds the defaults and fills empty slugs, as a save would
 *   6. listCmsDocumentMediaStep - reads the media records the submitted values name
 *   7. listCmsRelatedDocumentsStep - reads the live documents the submitted relationships name, in one
 *      parallelize() with step 6
 *   8. validateCmsDocumentStep - lists the problems of the shape, the media values without a record, the
 *      relationships naming no live document and the taken values
 *
 * It runs no write step, so it has nothing to compensate.
 */
export const validateCmsDocumentWorkflow = createWorkflow(
  "validate-cms-document",
  (input: ValidateCmsDocumentWorkflowInput) => {
    // Picked once, as each field read of the input in the composition copies the whole input with its body.
    const request = transform({ input }, ({ input }) => ({
      collection: input.collection,
      actor_id: input.actor_id,
      id: input.id,
    }))
    const body = transform({ input }, ({ input }) => input.document)
    const submittedFields = transform({ body }, ({ body }) => Object.keys(body))

    const collectionFlags = getCmsCollectionStep({
      collection: request.collection,
    })
    const mode = transform({ collectionFlags }, ({ collectionFlags }) =>
      prepareSaveMode(collectionFlags.drafts)
    )
    const stored = when(
      "get-cms-edited-document",
      { request },
      ({ request }) => request.id !== undefined
    ).then(() =>
      getCmsDocumentStep({
        collection: request.collection,
        id: request.id as string,
      })
    )
    const latestVersion = when(
      "get-cms-edited-version",
      { request, collectionFlags },
      ({ request, collectionFlags }) =>
        request.id !== undefined && collectionFlags.drafts
    ).then(() =>
      findCmsLatestVersionStep({
        collection: request.collection,
        document_id: request.id as string,
        locale: null,
        with_snapshot: true,
      })
    )

    // The form edits the latest version over the row, so the check starts from it.
    const formDocument = transform(
      { stored, latestVersion },
      ({ stored, latestVersion }) =>
        stored && buildEditedDocument(stored, latestVersion?.snapshot)
    )
    const listedTaken = when(
      "check-cms-taken-values",
      { stored, collectionFlags },
      ({ stored, collectionFlags }) =>
        isSavedToRow(collectionFlags.drafts, stored)
    ).then(() => {
      // An empty slug is built from the source the document will have, sent or stored.
      const editedDocument = transform(
        { body, formDocument },
        ({ body, formDocument }) => ({
          ...formDocument,
          ...body,
        })
      )

      return listCmsTakenValuesStep({
        collection: request.collection,
        document: editedDocument,
        id: request.id,
      })
    })
    const takenValues = transform(
      { listedTaken },
      ({ listedTaken }): TakenValues => listedTaken ?? {}
    )

    const prepared = prepareCmsDocumentInputStep({
      collection: request.collection,
      actor_id: request.actor_id,
      document: body,
      taken_values: takenValues,
      stored: formDocument,
    })

    const [mediaRead, related] = parallelize(
      listCmsDocumentMediaStep({
        collection: request.collection,
        documents: transform({ prepared }, ({ prepared }) => [
          buildPreparedContent(prepared),
        ]),
      }),
      listCmsRelatedDocumentsStep({
        collection: request.collection,
        document: prepared.field_values,
      })
    )

    const validation = validateCmsDocumentStep({
      collection: request.collection,
      document: prepared.field_values,
      areas: prepared.areas,
      submitted_fields: submittedFields,
      filled_slugs: prepared.filled_slugs,
      taken_values: takenValues,
      stored: formDocument,
      mode,
      report: true,
      media_read: mediaRead,
      related,
    })
    const errors = transform(
      { validation },
      ({ validation }) => validation.errors
    )

    return new WorkflowResponse(errors)
  }
)
