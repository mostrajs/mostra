import { normalizeLocale } from "@medusajs/framework/utils"
import {
  createWorkflow,
  parallelize,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { validateCmsDraftsStep } from "../steps/validate-cms-drafts"
import { getCmsDocumentStep } from "../steps/get-cms-document"
import { listCmsVersionsStep } from "../steps/list-cms-versions"
import { validateCmsVersionLocaleStep } from "../steps/validate-cms-version-locale"

export type ListCmsDocumentVersionsWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The document's id. */
  id: string
  /** A language's history, in any case; the base stream's when left out. */
  locale?: string
  limit: number
  offset: number
}

/**
 * Lists one page of a document's history, newest first, without the snapshots: the base stream's, or a
 * language's. A language the store no longer lists keeps its history.
 *
 * Step order:
 *   1. validateCmsDraftsStep - refuses a collection without drafts, which has no versions
 *   2. when("validate-cms-history-locale"), with a locale: validateCmsVersionLocaleStep - refuses the base
 *      language, whose versions are the base stream's
 *   3. getCmsDocumentStep - reads the document's own row, or throws `NOT_FOUND`
 *   4. listCmsVersionsStep - reads the page of its versions, with the total count, in one parallelize()
 *      with step 3
 *
 * The workflow only reads, so it has nothing to compensate.
 */
export const listCmsDocumentVersionsWorkflow = createWorkflow(
  "list-cms-document-versions",
  (input: ListCmsDocumentVersionsWorkflowInput) => {
    validateCmsDraftsStep({ collection: input.collection })

    const locale = transform({ input }, ({ input }) =>
      input.locale ? normalizeLocale(input.locale) : null
    )

    when(
      "validate-cms-history-locale",
      { locale },
      ({ locale }) => !!locale
    ).then(() => {
      validateCmsVersionLocaleStep({ locale: locale as string })
    })

    const [, page] = parallelize(
      getCmsDocumentStep({
        collection: input.collection,
        id: input.id,
        with_areas: false,
      }),
      listCmsVersionsStep({
        collection: input.collection,
        document_id: input.id,
        locale,
        limit: input.limit,
        offset: input.offset,
      })
    )

    return new WorkflowResponse(page)
  }
)
