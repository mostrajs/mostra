import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildStoreFilters,
  type DocumentStatus,
  type RegistryCollection,
} from "../../../lib/collection"
import {
  buildDocumentAreas,
  prepareManyToManyRead,
} from "../../../lib/document"
import { isRichTextField } from "../../../lib/field"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { Registry } from "../../../lib/registry"
import type { DocumentRow } from "../types/document"
import type { DocumentReadPlan } from "../types/document-read-plan"
import type { CmsDocumentReadOptions } from "../types/document-read"
import { buildDocumentGraphConfig } from "../utils/build-document-graph-config"
import { buildDocumentGraphOptions } from "../utils/build-document-graph-options"
import { buildSelectedRead } from "../utils/build-selected-read"

export type ListCmsDocumentsInput = CmsDocumentReadOptions & {
  /** The collection's slug. */
  collection: string
  /** Free text matched against the model's searchable columns. */
  q?: string
  status?: DocumentStatus
  /** A scalar column, with `-` in front for descending, as in Medusa's `order`. */
  order?: string
  limit: number
  offset: number
  /**
   * Values of the collection's filterable fields, as the store's list route validated them: a boolean,
   * or one value or a list, of which a document must hold any, `{ featured: true, tag_ids: ["tag_1"] }`. An
   * object passes to Query as it is, and so does the value of a key that is no filterable field. `$and`
   * and `$or` take a list of such filters.
   */
  filters?: Record<string, unknown>
}

export type ListCmsDocumentsOutput = {
  documents: DocumentRow[]
  count: number
}

/** Newest edits first, when the caller sends no `order`. */
const DEFAULT_ORDER = "-updated_at"

/** The most documents a page that reads areas holds (main spec D10). */
const AREAS_PAGE_SIZE_MAX = 50

/** The Admin's read of a page: the columns alone, without areas. */
const COLUMNS_READ: DocumentReadPlan = { fields: ["*"], withAreas: false }

/** The column a page is ordered by, and the direction. */
type PageOrder = { column: string; direction: "ASC" | "DESC" }

/**
 * Parses an `order` as Medusa writes it, a column with `-` in front for descending.
 *
 * @param order - Such as `-updated_at`.
 * @returns The column and the direction.
 */
const parseOrder = (order: string): PageOrder => {
  if (order.startsWith("-")) {
    return { column: order.slice(1), direction: "DESC" }
  }

  return { column: order, direction: "ASC" }
}

/**
 * Validates that documents can be ordered by a column.
 *
 * @param collection - The documents' collection.
 * @param column - The column asked for.
 * @throws `INVALID_DATA` for what is no scalar column of the model, and for a rich text column.
 */
const validateOrderColumn = (
  collection: RegistryCollection,
  column: string
): void => {
  if (!collection.columns.includes(column)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Order field ${column} is not a column of ${collection.slug}`
    )
  }

  const field = collection.fields.find(({ name }) => name === column)

  // A rich text column holds a document as JSON, whose text says nothing of its order.
  if (field && isRichTextField(field)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Order field ${column} holds rich text, which cannot be ordered`
    )
  }
}

/**
 * Validates that a page of documents is small enough for what it reads.
 *
 * @param read - What the page reads.
 * @param limit - The number of documents asked for.
 * @throws `INVALID_DATA` for a page that reads areas and holds more than 50 documents.
 */
const validatePageSize = (read: DocumentReadPlan, limit: number): void => {
  if (read.withAreas && limit > AREAS_PAGE_SIZE_MAX) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `A list that reads areas takes at most ${AREAS_PAGE_SIZE_MAX} documents`
    )
  }
}

/**
 * Builds the filters of the page: the store's own, each in its field's operator through
 * `buildStoreFilters`, a relation's object with its target's, then the search and the status, which keep
 * their value over a filter of the same name.
 *
 * @param collections - Every collection, by slug, which a relation's object reaches.
 * @param input - The step's input.
 * @returns The filters.
 */
const buildListFilters = (
  collections: Registry["collections"],
  { collection, filters, q, status }: ListCmsDocumentsInput
): Record<string, unknown> => {
  const listFilters = buildStoreFilters(collections, collection, filters)

  if (q) {
    listFilters.q = q
  }

  if (status) {
    listFilters.mostra_status = status
  }

  return listFilters
}

/**
 * Builds one document of a page as the step answers it: the ids of each selected `manyToMany` under its
 * key of ids, and the areas under their names when the read holds them.
 *
 * @param registry - The resolved registry.
 * @param collection - The documents' collection.
 * @param read - What the page reads.
 * @param row - The document as Query reads it.
 * @returns The document.
 */
const buildPageDocument = (
  registry: Registry,
  collection: RegistryCollection,
  read: DocumentReadPlan,
  row: DocumentRow
): DocumentRow => {
  const document = prepareManyToManyRead(
    collection.idsKeyRelations,
    row,
    read.selection
  )

  if (!read.withAreas) {
    return document
  }

  const areas = buildDocumentAreas(registry, collection, document)

  return { ...document, ...areas }
}

/**
 * Lists one page of a collection's documents through `query.graph`, which leaves out soft-deleted
 * documents, with the total count. `buildListFilters` builds the filters, and `q` reaches the model's
 * generated list method, Medusa's free-text search over the columns marked `.searchable()`. Filters,
 * search and order work on the base values.
 *
 * Without `fields` it reads the columns. With them it reads only what `buildSelectedRead` selects, and
 * builds each document's areas when they name one, as `get-cms-document` does. `buildDocumentGraphOptions`
 * says how `cache` and `locale` change the read.
 *
 * @throws `NOT_FOUND` for an unknown collection, and `INVALID_DATA` for an `order` that is not a
 * scalar column of its model, or that holds rich text, and for `fields` naming an area on a page of more
 * than 50.
 */
export const listCmsDocumentsStep = createStep(
  "list-cms-documents",
  async (input: ListCmsDocumentsInput, { container }) => {
    const cmsService = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cmsService.getCollection(
      input.collection
    )
    const read = input.fields
      ? buildSelectedRead(registry, collection, input.fields)
      : COLUMNS_READ
    const order = parseOrder(input.order ?? DEFAULT_ORDER)

    validateOrderColumn(collection, order.column)
    validatePageSize(read, input.limit)

    const filters = buildListFilters(registry.collections, input)
    const pagination = {
      skip: input.offset,
      take: input.limit,
      order: { [order.column]: order.direction },
    }
    const graphConfig = {
      ...buildDocumentGraphConfig(collection, read, filters),
      pagination,
    }
    const graphOptions = buildDocumentGraphOptions(collection, input)

    const { data, metadata } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph(graphConfig, graphOptions)
    const documents = data.map((row) =>
      buildPageDocument(registry, collection, read, row)
    )
    const count = metadata?.count ?? data.length

    return new StepResponse<ListCmsDocumentsOutput>({ documents, count })
  }
)
