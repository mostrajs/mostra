import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type {
  DocumentStatus,
  RegistryCollection,
} from "../../../lib/collection"
import type { Logger } from "@medusajs/framework/types"
import {
  buildDocumentAreas,
  formatAreaBlockPath,
  prepareManyToManyRead,
  listStoredBlocks,
  listAreaRows,
  type DocumentAreaRow,
} from "../../../lib/document"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { Registry } from "../../../lib/registry"
import type { DocumentRow } from "../types/document"
import type { DocumentReadPlan } from "../types/document-read-plan"
import type { CmsDocumentReadOptions } from "../types/document-read"
import { buildDocumentGraphConfig } from "../utils/build-document-graph-config"
import { buildDocumentGraphOptions } from "../utils/build-document-graph-options"
import { buildSelectedRead } from "../utils/build-selected-read"
import { FieldType } from "../../../lib/config"

export type GetCmsDocumentInput = CmsDocumentReadOptions & {
  /** The collection's slug. */
  collection: string
  /**
   * Read the areas with their blocks; `true` by default. A caller that needs only the document's own
   * columns, such as a check that it exists, leaves them out.
   */
  with_areas?: boolean
  /** Only a document in this status is found, as the store reads published ones only. */
  status?: DocumentStatus
} & (
    | {
        /** The document's id. */
        id: string
        slug?: never
      }
    | {
        /** The value of the collection's slug field. */
        slug: string
        id?: never
      }
  )

/**
 * Takes the column of a collection's slug field.
 *
 * @param collection - The collection.
 * @returns The column.
 * @throws `NOT_FOUND` when the collection has no slug field.
 */
const getSlugColumn = (collection: RegistryCollection): string => {
  const field = collection.fields.find(({ kind }) => kind === FieldType.SLUG)

  if (!field) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Collection "${collection.slug}" has no slug field`
    )
  }

  return field.name
}

/**
 * Builds the filters that find the document, by its slug or its id, and in the status asked for.
 *
 * @param collection - The document's collection.
 * @param input - The step's input.
 * @returns The filters.
 * @throws `NOT_FOUND` for a slug when the collection has no slug field.
 */
const buildDocumentFilters = (
  collection: RegistryCollection,
  { id, slug, status }: GetCmsDocumentInput
): Record<string, unknown> => {
  const filters: Record<string, unknown> = {}

  if (slug === undefined) {
    filters.id = id
  } else {
    const column = getSlugColumn(collection)

    filters[column] = slug
  }

  if (status) {
    filters.mostra_status = status
  }

  return filters
}

/**
 * Lists the fields that read a whole document: its own columns, the ids of each `manyToMany` it has a
 * field for and, with its areas, the area rows with the blocks of every configured type.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param withAreas - Whether the areas are read.
 * @returns The fields.
 */
const listAllFields = (
  registry: Registry,
  collection: RegistryCollection,
  withAreas: boolean
): string[] => {
  const relationFields = Object.values(collection.idsKeyRelations).map(
    (relation) => `${relation}.id`
  )

  if (!withAreas) {
    return ["*", ...relationFields]
  }

  return [
    "*",
    ...relationFields,
    "mostra_areas.*",
    ...Object.values(registry.blocks).map(({ relation }) =>
      formatAreaBlockPath(relation, "*")
    ),
  ]
}

/**
 * Builds the read of a whole document: its own columns, the ids of each `manyToMany` and, unless the
 * caller leaves them out or the collection has none, its areas.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param withAreas - The step's `with_areas`.
 * @returns The read.
 */
const buildWholeRead = (
  registry: Registry,
  collection: RegistryCollection,
  withAreas: boolean | undefined
): DocumentReadPlan => {
  const readsAreas = withAreas !== false && collection.areas.length > 0
  const fields = listAllFields(registry, collection, readsAreas)

  return { fields, withAreas: readsAreas }
}

/**
 * Builds the error for a document that was not found, which names what it was searched by.
 *
 * @param input - The step's input.
 * @returns The error.
 */
const buildNotFoundError = ({
  collection,
  id,
  slug,
}: GetCmsDocumentInput): MedusaError => {
  const label =
    slug === undefined ? `Document "${id}"` : `Document with slug "${slug}"`

  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    `${label} was not found in collection "${collection}"`
  )
}

/**
 * Picks of each area row of a document the columns that place it. A save needs no more of them, and their
 * blocks are in the document's areas already.
 *
 * @param row - The document as Query reads it.
 * @returns The rows, without their blocks and other columns.
 */
const pickAreaRowColumns = (row: Record<string, unknown>): DocumentAreaRow[] =>
  listAreaRows(row).map(({ id, mostra_name, mostra_parent_id }) => ({
    id,
    mostra_name,
    mostra_parent_id,
  }))

/**
 * Lists the area rows whose `mostra_parent_id` names no block the document has.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document as the step answers it.
 * @returns The rows.
 */
const listStrayAreaRows = (
  registry: Registry,
  collection: RegistryCollection,
  document: DocumentRow
): DocumentAreaRow[] => {
  const blocks = listStoredBlocks(registry, collection, document)
  const blockIds = new Set(blocks.map(({ block }) => block.id))

  return listAreaRows(document).filter(
    ({ mostra_parent_id }) =>
      mostra_parent_id !== null && !blockIds.has(mostra_parent_id)
  )
}

/**
 * Builds a document with its areas: its area rows under `mostra_areas`, with the columns that place them,
 * and its areas under their names, as `buildDocumentAreas` builds them, so each block is held once.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param row - The document as read, with the ids of its `manyToMany`.
 * @returns The document.
 */
const buildDocumentWithAreas = (
  registry: Registry,
  collection: RegistryCollection,
  row: DocumentRow
): DocumentRow => {
  const areaRows = pickAreaRowColumns(row)
  const areas = buildDocumentAreas(registry, collection, row)

  return { ...row, mostra_areas: areaRows, ...areas }
}

/**
 * Logs once at `warn` the area rows of a document whose `mostra_parent_id` names no block it holds.
 *
 * @param logger - Medusa's logger.
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document with its areas.
 */
const reportStrayAreaRows = (
  logger: Logger,
  registry: Registry,
  collection: RegistryCollection,
  document: DocumentRow
): void => {
  const strayRows = listStrayAreaRows(registry, collection, document)

  if (!strayRows.length) {
    return
  }

  const strayRowIdsText = strayRows.map(({ id }) => id).join(", ")

  logger.warn(
    `${LOG_PREFIX} Document "${document.id}" of "${collection.slug}" has area rows no block it reads holds: ${strayRowIdsText}`
  )
}

/**
 * Reads one document of a collection by its id or its slug through `query.graph`, which leaves out
 * soft-deleted rows, so a deleted document is not found either. It answers the document's own columns, the
 * ids of each `manyToMany` under its key of ids, sorted, and its areas as `buildDocumentWithAreas` builds
 * them. With `with_areas` set to `false` it reads the own columns only, and with `fields` only what
 * `buildSelectedRead` selects. `buildDocumentGraphOptions` says how `cache` and `locale` change the read.
 *
 * An area row whose `mostra_parent_id` names no block the read holds, such as one left behind by a row
 * deleted outside the plugin, is left out and logged by `reportStrayAreaRows`. A read of selected fields
 * leaves such rows out without a word, as the block types it does not read hold some.
 *
 * @throws `NOT_FOUND` for an unknown collection, a slug read of a collection without a slug field, and
 * an unknown or deleted document, or one not in the `status` asked for.
 */
export const getCmsDocumentStep = createStep(
  "get-cms-document",
  async (input: GetCmsDocumentInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const filters = buildDocumentFilters(collection, input)
    const read = input.fields
      ? buildSelectedRead(registry, collection, input.fields)
      : buildWholeRead(registry, collection, input.with_areas)
    const graphConfig = buildDocumentGraphConfig(collection, read, filters)
    const graphOptions = buildDocumentGraphOptions(collection, input)

    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph(graphConfig, graphOptions)
    const [found] = data

    if (!found) {
      throw buildNotFoundError(input)
    }

    const row = prepareManyToManyRead(
      collection.idsKeyRelations,
      found,
      read.selection
    )

    if (!read.withAreas) {
      return new StepResponse<DocumentRow>(row)
    }

    const document = buildDocumentWithAreas(registry, collection, row)

    // Selected fields leave block types out, so the areas of their blocks are no stray rows.
    if (!read.selection) {
      const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

      reportStrayAreaRows(logger, registry, collection, document)
    }

    return new StepResponse<DocumentRow>(document)
  }
)
