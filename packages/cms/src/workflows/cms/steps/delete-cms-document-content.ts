import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryCollection } from "../../../lib/collection"
import {
  formatAreaBlockPath,
  listLiveRowIds,
  listRevivedRowIds,
  type RowIds,
  listAllRowIds,
} from "../../../lib/document"
import {
  formatEntityName,
  formatGeneratedMethodName,
  GeneratedMethodVerb,
} from "../../../lib/model"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { Registry } from "../../../lib/registry"

export type DeleteCmsDocumentContentInput = {
  /** The collection's slug. */
  collection: string
  /** The id of the document the rows belong to. */
  id: string
  /** The delete calls of the write. */
  delete: RowIds
}

/** What the compensation restores: the ids this run deleted, and the rows live before it. */
type DeletedRows = { deleted: RowIds; live: RowIds }

/** What a write that deletes nothing hands its compensation: nothing to restore. */
const NOTHING_DELETED: DeletedRows = { deleted: [], live: [] }

type GeneratedWriteMethod = (
  ids: string[]
) => Promise<Record<string, string[]> | void>

/**
 * Lists the fields that read the ids of a document's live rows: its own and, when its collection has areas,
 * those of its area rows and of their blocks of every configured type.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @returns The fields.
 */
const listIdFields = (
  registry: Registry,
  collection: RegistryCollection
): string[] => {
  if (!collection.areas.length) {
    return ["id"]
  }

  const blockFields = Object.values(registry.blocks).map(({ relation }) =>
    formatAreaBlockPath(relation, "id")
  )

  return ["id", "mostra_areas.id", ...blockFields]
}

/**
 * Soft-deletes the rows a write removes - the blocks a save drops, or the document itself - through the
 * generated methods of the collection's module service; the models' cascades soft-delete what hangs
 * under them. A write that removes nothing reads nothing, makes no call and keeps nothing to undo.
 *
 * Before the first call it reads the ids of the document's live rows from the database, as a document built
 * from the config leaves out the blocks the config no longer reaches. It returns them, every model's in one
 * list, so a delete of the document can delete the translations of every row it removed. A write that
 * removes nothing returns none.
 *
 * Each call is its own transaction. A call that fails after others were made answers a permanent failure
 * holding them, so the compensation restores them; a first call that fails is thrown as it is.
 *
 * The compensation restores the deleted rows, then soft-deletes again what the restore brought back and
 * was not live before the delete, as `listRevivedRowIds` finds it, so a row deleted by an earlier save
 * stays deleted. Rows the config gives no way to read stay restored: those of a block type it no longer
 * has, and every area row and block of a collection it gives no areas.
 */
export const deleteCmsDocumentContentStep = createStep(
  "delete-cms-document-content",
  async (input: DeleteCmsDocumentContentInput, { container }) => {
    if (!input.delete.length) {
      return new StepResponse<string[], DeletedRows>([], NOTHING_DELETED)
    }

    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const contentService = container.resolve<
      Record<string, GeneratedWriteMethod>
    >(registry.module)
    const entity = formatEntityName(collection.key)
    const fields = listIdFields(registry, collection)

    // The live rows are read before the delete, for the compensation and the translations.
    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph({ entity, fields, filters: { id: input.id } })
    const [documentRow] = data
    const live = listLiveRowIds(registry, collection, documentRow)

    for (const [index, { serviceKey, ids }] of input.delete.entries()) {
      try {
        await contentService[
          formatGeneratedMethodName(GeneratedMethodVerb.SOFT_DELETE, serviceKey)
        ](ids)
      } catch (error) {
        if (index === 0) {
          throw error
        }

        return StepResponse.permanentFailure((error as Error).message, {
          deleted: input.delete.slice(0, index),
          live,
        })
      }
    }

    const liveIds = listAllRowIds(live)

    return new StepResponse<string[], DeletedRows>(liveIds, {
      deleted: input.delete,
      live,
    })
  },
  async (deletedRows: DeletedRows | undefined, { container }) => {
    if (!deletedRows?.deleted.length) {
      return
    }

    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { module } = await cmsService.getRegistry()
    const contentService =
      container.resolve<Record<string, GeneratedWriteMethod>>(module)

    for (const { serviceKey, ids } of deletedRows.deleted) {
      const restored =
        (await contentService[
          formatGeneratedMethodName(GeneratedMethodVerb.RESTORE, serviceKey)
        ](ids)) ?? {}

      for (const revived of listRevivedRowIds(restored, deletedRows.live)) {
        await contentService[
          formatGeneratedMethodName(
            GeneratedMethodVerb.SOFT_DELETE,
            revived.serviceKey
          )
        ](revived.ids)
      }
    }
  }
)
