import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { prepareDocumentWrite } from "../../../lib/document/rows/prepare-document-write"
import { splitDocumentAreas } from "../../../lib/document/areas/split-document-areas"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { DocumentRow } from "../types/document"

export type PrepareCmsPublishInput = {
  /** The collection's slug. */
  collection: string
  /** The document as stored, with its areas as `get-cms-document` reads them. */
  stored: DocumentRow
  /**
   * The latest version's content, as `prepare-cms-version-snapshot` filters it through the current config.
   * Empty for a document without versions.
   */
  content: Record<string, unknown>
}

/**
 * Decides the calls that publish a document, through `prepareDocumentWrite`: an update of its row with
 * the latest version's fields, its status set to `published` and `mostra_published_at` to now, and its areas
 * written as the content holds them, so a block added in a draft is created and one removed is
 * deleted. The editor stored on the row is kept.
 *
 * A document without versions publishes its row as it is. The time and the ids of new rows are taken
 * here, so a retry of the workflow writes the same ones. Whether there is anything new to publish is for
 * `validate-cms-publish` to check.
 */
export const prepareCmsPublishStep = createStep(
  "prepare-cms-publish",
  async (input: PrepareCmsPublishInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const { values, areas } = splitDocumentAreas(collection, input.content)
    const publishedValues = {
      ...values,
      mostra_status: "published",
      mostra_published_at: new Date(),
    }

    return new StepResponse<DocumentWrite>(
      prepareDocumentWrite(
        registry,
        collection,
        input.stored.id,
        input.stored,
        { values: publishedValues, areas }
      )
    )
  }
)
