import { pluralize } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryCollection } from "../../../lib/collection/types/collection"
import { listStoredBlocks } from "../../../lib/document/blocks/list-stored-blocks"
import { listAreaRows } from "../../../lib/document/utils/list-area-rows"
import { prepareManyToManyWrite } from "../../../lib/document/relations/prepare-many-to-many-write"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { DocumentWrite } from "../../../lib/document/types/document-write"
import type { Registry } from "../../../lib/registry/types/registry"

export type UpdateCmsDocumentContentInput = {
  /** The collection's slug. */
  collection: string
  /** The update calls of the write. */
  update: DocumentWrite["update"]
  /**
   * The document as `get-cms-document` read it before the save, with its areas, whose values the
   * compensation writes back.
   */
  stored: Record<string, unknown>
}

/** What the compensation writes back: per model, each updated row with the stored values of its columns. */
type StoredRows = DocumentWrite["update"]

type Write = (data: unknown) => Promise<unknown>

/**
 * Builds a map of the rows of a stored document by id: the document itself, its area rows, and its blocks at
 * any depth. The document's ids of each `manyToMany` go under its relation, as a write names them.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param stored - The stored document.
 * @returns The rows by id.
 */
const buildStoredRowMap = (
  registry: Registry,
  collection: RegistryCollection,
  stored: Record<string, unknown>
): Map<unknown, Record<string, unknown>> => {
  const placedBlocks = listStoredBlocks(registry, collection, stored)
  const blocks = placedBlocks.map(({ block }) => block)
  const document = prepareManyToManyWrite(collection.idsKeyRelations, stored)
  const rows = [document, ...listAreaRows(stored), ...blocks]

  return new Map(rows.map((row) => [row.id, row]))
}

/**
 * Picks the stored values of the columns a row's update writes.
 *
 * @param written - The row as the update writes it.
 * @param stored - The same row as stored, or nothing when the document does not hold it.
 * @returns The row's id and its stored values, `undefined` for a column the stored row does not hold.
 */
const pickStoredColumns = (
  { id, ...columns }: Record<string, unknown>,
  stored: Record<string, unknown> | undefined
): Record<string, unknown> => {
  const row: Record<string, unknown> = { id }

  for (const column of Object.keys(columns)) {
    row[column] = stored?.[column]
  }

  return row
}

/**
 * Lists what the compensation writes back for the calls made: each row with the stored values of the
 * columns it wrote.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param stored - The stored document.
 * @param calls - The update calls made.
 * @returns The rows to write back, per model.
 */
const listStoredRows = (
  registry: Registry,
  collection: RegistryCollection,
  stored: Record<string, unknown>,
  calls: DocumentWrite["update"]
): StoredRows => {
  const storedRows = buildStoredRowMap(registry, collection, stored)

  return calls.map(({ key, rows }) => ({
    key,
    rows: rows.map((row) => pickStoredColumns(row, storedRows.get(row.id))),
  }))
}

/**
 * Updates a document's rows, its own and its blocks', through the generated methods of the collection's
 * module service. It returns nothing: a caller that needs the rows reads the document back.
 *
 * Each call is its own transaction; the calls run in the write's order. A call that fails after others
 * were made answers a permanent failure holding them, so the compensation writes them back; a first call
 * that fails is thrown as it is.
 *
 * The compensation updates each row back to its stored values, for the columns this run wrote, found in
 * the stored document. A `manyToMany` the run wrote gets its stored ids back, so its pivot rows are restored.
 */
export const updateCmsDocumentContentStep = createStep(
  "update-cms-document-content",
  async (input: UpdateCmsDocumentContentInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const service = container.resolve<Record<string, Write>>(registry.module)

    for (const [index, { key, rows }] of input.update.entries()) {
      try {
        await service[`update${pluralize(key)}`](rows)
      } catch (error) {
        if (index === 0) {
          throw error
        }

        return StepResponse.permanentFailure(
          (error as Error).message,
          listStoredRows(
            registry,
            collection,
            input.stored,
            input.update.slice(0, index)
          )
        )
      }
    }

    return new StepResponse<void, StoredRows>(
      undefined,
      listStoredRows(registry, collection, input.stored, input.update)
    )
  },
  async (storedRows: StoredRows | undefined, { container }) => {
    if (!storedRows) {
      return
    }

    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { module } = await cms.getRegistry()
    const service = container.resolve<Record<string, Write>>(module)

    for (const { key, rows } of storedRows) {
      await service[`update${pluralize(key)}`](rows)
    }
  }
)
