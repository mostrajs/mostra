import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  buildStoreFilters,
  type RegistryCollection,
} from "../../../lib/collection"
import {
  buildDocumentAreas,
  prepareManyToManyRead,
  buildStoreReadContext,
  buildStoreReadFields,
  buildStoreSelection,
  hasSelectedAreas,
  type DocumentStatus,
} from "../../../lib/document"
import { formatEntityName } from "../../../lib/model"
import { isRichTextField } from "../../../lib/field"
import { CMS_MODULE } from "../../../modules/cms"
import type CmsModuleService from "../../../modules/cms/service"
import type { Registry } from "../../../lib/registry"
import type { DocumentRow } from "../types/document"
import { buildDocumentGraphOptions } from "../utils/build-document-graph-options"

export type ListCmsDocumentsInput = {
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
   * Read through the Caching Module; `false` by default. Only the store's reads set it: the Admin and a
   * write read the database.
   */
  cache?: boolean
  /**
   * The language of a store's read, as Medusa normalizes it: Query lays the translations in it over the base
   * values of the document, its blocks and its related documents. The Admin and a write leave it out and
   * read the base values.
   */
  locale?: string
  /**
   * The store's selection, the fields Medusa resolved for the request: only the columns, areas, block
   * types and block fields they name are read. The Admin leaves it out and reads the columns.
   */
  fields?: string[]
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

/** What the step hands `query.graph`. */
type GraphConfig = {
  entity: string
  fields: string[]
  filters: Record<string, unknown>
  pagination: { skip: number; take: number; order: Record<string, string> }
  context?: Record<string, unknown>
}

/** Newest edits first, when the caller sends no `order`. */
const DEFAULT_ORDER = "-updated_at"

/** The most documents a page that reads areas holds (main spec D10). */
const AREAS_PAGE_SIZE_MAX = 50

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
 * Lists one page of a collection's documents, with the total count.
 *
 * Reads through Query, which leaves out soft-deleted documents. A filterable field's values match a
 * document that holds any of them: `$in` on a column of one value, `$overlap` on an array column, and
 * the ids of a `manyToMany` through its pivot. A relation's object matches a document with a related
 * document that meets it, published and not deleted whatever the caller sends. It loads no relations but those the store's selection
 * names: the ids of a `manyToMany` whose key of ids it names, which it answers under the key, sorted, and
 * each relation to a registered collection it names, which it answers under the relation's name. `q` reaches the model's
 * generated list method, Medusa's free-text search over the columns marked `.searchable()`; on a
 * model without any it filters nothing. Reads the database unless `cache` is set; a cached read is
 * tagged with the collection's list tag too, as an empty page gets no tag of its own. With `locale`,
 * Query answers the translations in that language, and a cached read also carries Medusa's translation
 * list tag, which every write of a translation clears. Filters, search and order work on the base values.
 *
 * With `fields`, reads only what they select, through `buildStoreSelection` and `buildStoreReadFields`,
 * and builds each document's areas when they name one, as `get-cms-document` does. A path through a
 * relation to a registered collection reads its published documents only, through the Query context of
 * `buildStoreReadContext`, which the host's module service reads as it extends `MostraService`. A key of
 * ids read with its relation's path so holds the ids of the published documents only.
 *
 * @throws `NOT_FOUND` for an unknown collection, and `INVALID_DATA` for an `order` that is not a
 * scalar column of its model, or that holds rich text, and for `fields` naming an area on a page of more
 * than 50.
 */
export const listCmsDocumentsStep = createStep(
  "list-cms-documents",
  async (input: ListCmsDocumentsInput, { container }) => {
    const cms = container.resolve<CmsModuleService>(CMS_MODULE)
    const { registry, collection } = await cms.getCollection(input.collection)
    const selection =
      input.fields && buildStoreSelection(registry, collection, input.fields)
    const withAreas = selection !== undefined && hasSelectedAreas(selection)
    const order = input.order ?? DEFAULT_ORDER
    const column = order.replace(/^-/, "")

    validateOrderColumn(collection, column)

    if (withAreas && input.limit > AREAS_PAGE_SIZE_MAX) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `A list that reads areas takes at most ${AREAS_PAGE_SIZE_MAX} documents`
      )
    }

    const entity = formatEntityName(collection.key)
    const fields = selection
      ? buildStoreReadFields(registry, collection, selection)
      : ["*"]
    const filters = buildListFilters(registry.collections, input)
    const direction = order.startsWith("-") ? "DESC" : "ASC"
    const pagination = {
      skip: input.offset,
      take: input.limit,
      order: { [column]: direction },
    }
    const graphOptions = buildDocumentGraphOptions(collection, {
      cached: input.cache,
      locale: input.locale,
    })
    const context = selection && buildStoreReadContext(selection)
    const graphConfig: GraphConfig = { entity, fields, filters, pagination }

    if (context) {
      graphConfig.context = context
    }

    const { data, metadata } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph(graphConfig, graphOptions)
    const count = metadata?.count ?? data.length
    const rows = data.map((row) =>
      prepareManyToManyRead(collection.idsKeyRelations, row, selection)
    )

    if (!withAreas) {
      return new StepResponse<ListCmsDocumentsOutput>({
        documents: rows,
        count,
      })
    }

    const documents = rows.map((row) => {
      const areas = buildDocumentAreas(registry, collection, row)

      return { ...row, ...areas }
    })

    return new StepResponse<ListCmsDocumentsOutput>({ documents, count })
  }
)
