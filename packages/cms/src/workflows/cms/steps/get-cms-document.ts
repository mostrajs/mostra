import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RegistryCollection } from "../../../lib/collection/types/collection"
import { buildDocumentAreas } from "../../../lib/document/areas/build-document-areas"
import { prepareManyToManyRead } from "../../../lib/document/relations/prepare-many-to-many-read"
import { buildStoreReadContext } from "../../../lib/document/store/build-store-read-context"
import { buildStoreReadFields } from "../../../lib/document/store/build-store-read-fields"
import { buildStoreSelection } from "../../../lib/document/store/build-store-selection"
import { hasSelectedAreas } from "../../../lib/document/store/utils/has-selected-areas"
import { formatEntityName } from "../../../lib/model/format-entity-name"
import { listStoredBlocks } from "../../../lib/document/blocks/list-stored-blocks"
import { listAreaRows } from "../../../lib/document/utils/list-area-rows"
import { LOG_PREFIX } from "../../../shared/message/constants/log-prefix"
import { getCollection } from "../../../lib/registry/container/get-collection"
import { getRegistry } from "../../../lib/registry/container/get-registry"
import type { DocumentAreaRow } from "../../../lib/document/types/document-areas"
import type { Registry } from "../../../lib/registry/types/registry"
import type { DocumentRow, DocumentStatus } from "../types/document"
import { buildCacheOptions } from "../utils/build-cache-options"

export type GetCmsDocumentInput = {
  /** The collection's slug. */
  collection: string
  /**
   * Read the areas with their blocks; `true` by default. A caller that needs only the document's own
   * columns, such as a check that it exists, leaves them out.
   */
  with_areas?: boolean
  /** Only a document in this status is found, as the store reads published ones only. */
  status?: DocumentStatus
  /**
   * Read through the Caching Module; `false` by default. Only the store's reads set it: the Admin and a
   * write read the database.
   */
  cache?: boolean
  /**
   * The store's selection, the fields Medusa resolved for the request: only the columns, areas, block
   * types and block fields they name are read. The Admin and a write leave it out and read everything.
   */
  fields?: string[]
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

/** What the step hands `query.graph`. */
type GraphConfig = {
  entity: string
  fields: string[]
  filters: Record<string, unknown>
  context?: Record<string, unknown>
}

/**
 * Takes the column of a collection's slug field.
 *
 * @param collection - The collection.
 * @returns The column.
 * @throws `NOT_FOUND` when the collection has no slug field.
 */
const getSlugColumn = (collection: RegistryCollection): string => {
  const field = collection.fields.find(({ kind }) => kind === "slug")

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
    ...Object.values(registry.blocks).map(
      ({ relation }) => `mostra_areas.${relation}.*`
    ),
  ]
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
  const document =
    slug === undefined ? `Document "${id}"` : `Document with slug "${slug}"`

  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    `${document} was not found in collection "${collection}"`
  )
}

/**
 * Lists the area rows of a document with what places them alone. A save needs no more of them, and their
 * blocks are in the document's areas already.
 *
 * @param row - The document as Query reads it.
 * @returns The rows, without their blocks and other columns.
 */
const listAreaPlaces = (row: Record<string, unknown>): DocumentAreaRow[] =>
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
 * Reads one document of a collection by its id or its slug, with its own columns, the ids of each
 * `manyToMany` under its key of ids, sorted, its area rows under
 * `mostra_areas` with their `id`, `mostra_name` and `mostra_parent_id` only, which a save needs, and its
 * areas under their names, as `buildDocumentAreas` builds them, so each block is held once.
 *
 * Reads the database unless `cache` is set. A cached read is tagged with the collection's list tag
 * beside the tags of what it found, so a document not found yet is cleared once one is written.
 *
 * Reads through `query.graph`, which leaves out soft-deleted rows, so a deleted document is not found
 * either; the area rows, a block's areas included, as every area points at its document, are
 * followed through every configured block type's relation. With `with_areas` set to `false`, only the
 * document's own columns are read. With `fields`, only what they select is read, through
 * `buildStoreSelection` and `buildStoreReadFields`, and `with_areas` is theirs to say. A path through a
 * relation to a registered collection reads its published documents only, through the Query context of
 * `buildStoreReadContext`, which the host's module service reads as it extends `MostraService`, and keeps
 * them under the relation's name. A key of ids read with its relation's path so holds the ids of the
 * published documents only.
 *
 * An area row whose `mostra_parent_id` names no block the read holds - one left behind by a row deleted
 * outside the plugin, of a block type no longer configured, or past `maxDepth` - is left out, and logged
 * once at `warn`; a read of selected fields leaves such rows out without a word, as the block types it
 * does not read hold some.
 *
 * @throws `NOT_FOUND` for an unknown collection, a slug read of a collection without a slug field, and
 * an unknown or deleted document, or one not in the `status` asked for.
 */
export const getCmsDocumentStep = createStep(
  "get-cms-document",
  async (input: GetCmsDocumentInput, { container }) => {
    const registry = getRegistry(container)
    const { collection } = getCollection(container, input.collection)
    const selection =
      input.fields && buildStoreSelection(registry, collection, input.fields)
    const withAreas = selection
      ? hasSelectedAreas(selection)
      : input.with_areas !== false && collection.areas.length > 0
    const entity = formatEntityName(collection.key)
    const fields = selection
      ? buildStoreReadFields(registry, collection, selection)
      : listAllFields(registry, collection, withAreas)
    const filters = buildDocumentFilters(collection, input)
    const cacheOptions = buildCacheOptions(collection, input.cache)
    const context = selection && buildStoreReadContext(selection)
    const graphConfig: GraphConfig = { entity, fields, filters }

    if (context) {
      graphConfig.context = context
    }

    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph(graphConfig, cacheOptions)
    const [found] = data

    if (!found) {
      throw buildNotFoundError(input)
    }

    const row = prepareManyToManyRead(
      collection.idsKeyRelations,
      found,
      selection
    )

    if (!withAreas) {
      return new StepResponse<DocumentRow>(row)
    }

    const areaRows = listAreaPlaces(row)
    const areas = buildDocumentAreas(registry, collection, row)
    const document: DocumentRow = { ...row, mostra_areas: areaRows, ...areas }
    // Selected fields leave block types out, so the areas of their blocks are no stray rows.
    const strayRows = selection
      ? []
      : listStrayAreaRows(registry, collection, document)

    if (strayRows.length) {
      const ids = strayRows.map(({ id }) => id).join(", ")

      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .warn(
          `${LOG_PREFIX} Document "${document.id}" of "${input.collection}" has area rows no block it reads holds: ${ids}`
        )
    }

    return new StepResponse<DocumentRow>(document)
  }
)
