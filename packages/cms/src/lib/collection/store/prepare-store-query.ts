import { applyAndAndOrOperators } from "@medusajs/medusa/api/utils/common-validators/common"
import {
  createFindParams,
  createSelectParams,
} from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"
import type { CollectionStoreConfig } from "../../config"
import { STORE_PAGE_SIZE, STORE_PAGE_SIZE_MAX } from "../constants/store-query"
import type {
  StoreQuery,
  StoreQueryInput,
} from "../admin-shared/types/store-query"
import { buildFieldFilters } from "./utils/build-field-filters"
import { buildRelationFilter } from "./utils/build-relation-filter"
import { listAreaPaths } from "./utils/list-area-paths"
import { prepareFilterableFields } from "./prepare-filterable-fields"
import { validateStoreConfig } from "./validate-store-config"

/**
 * Builds what a collection's store routes hand to Medusa's `validateAndTransformQuery`: the query each
 * route takes and its `QueryConfig`, as Medusa's own store routes have them.
 *
 * The schemas are Medusa's: `createFindParams` for the list, without `with_deleted`, as the store never
 * reads deleted documents, and with its `limit` kept at 100 at most, which Medusa leaves open; and
 * `createSelectParams` for a single document. Both are strict, so any other key answers 400. The list
 * takes a key per field with `store: { filterable: true }` too, through `buildFieldFilter`, as Medusa's
 * store lists take `category_id`: one value or a list, and a date's operators.
 * Each relation in `relationFilterFields` takes an object of its target's filters, through `buildRelationFilter`, as Medusa's product list takes
 * `variants`. `$and` and `$or` combine them, through Medusa's `applyAndAndOrOperators` on a plain object, so an unknown key inside them is
 * dropped, as Medusa's product list drops it; the list is strict after it, so one at the top level answers
 * 400. Medusa hands them on as `req.filterableFields`.
 *
 * `allowed`, what a client may select with `fields`, is the collection's allowed store columns, as
 * `buildStoreColumns` lists them, and each area with the path of every block type and public block field
 * under it (main spec D20); it is never empty, so a project's `allowFields` adds to it. `defaults` are the
 * config's, or the default store columns - a single document's with the areas by name. Medusa applies
 * both, `fields`' syntax included.
 *
 * @param input - The collection's fields and store columns, its areas, the block types and the depth
 * they reach, and the filters of its relations.
 * @param storeConfig - The collection's `store` config, if any.
 * @param path - Where the config sits, for error messages.
 * @returns The list's and the single document's query.
 * @throws When the `store` config names a field that is not public, or sets a page size out of range,
 * and when a field is filterable that cannot be.
 */
export const prepareStoreQuery = (
  input: StoreQueryInput,
  storeConfig: CollectionStoreConfig = {},
  path: string
): StoreQuery => {
  const { storeColumns } = input
  const allowed = [
    ...storeColumns.allowed,
    ...listAreaPaths(input.areas, input, "", 1),
  ]

  validateStoreConfig(storeConfig, allowed, input.areas, path)

  const fieldFilters = buildFieldFilters(prepareFilterableFields(input, path))
  const relationFilters = Object.fromEntries(
    Object.entries(input.relationFilterFields).map(([name, fields]) => [
      name,
      buildRelationFilter(fields).optional(),
    ])
  )
  const combinedFilters = applyAndAndOrOperators(
    z.object({ ...fieldFilters, ...relationFilters })
  )

  const defaultLimit = storeConfig.list?.defaultLimit ?? STORE_PAGE_SIZE
  const findParams = createFindParams({ limit: defaultLimit }).omit({
    with_deleted: true,
  })

  return {
    list: {
      schema: z
        .strictObject({ ...combinedFilters.shape, ...findParams.shape })
        .refine(({ limit }) => limit <= STORE_PAGE_SIZE_MAX, {
          path: ["limit"],
          message: `Use a limit of at most ${STORE_PAGE_SIZE_MAX}`,
        }),
      config: {
        isList: true,
        defaultLimit,
        defaults: storeConfig.list?.defaults ?? storeColumns.defaults,
        allowed,
        storeRelationsLimit: storeConfig.list?.storeRelationsLimit,
      },
    },
    retrieve: {
      schema: z.strictObject(createSelectParams().shape),
      config: {
        defaults: storeConfig.retrieve?.defaults ?? [
          ...storeColumns.defaults,
          ...input.areas.map(({ name }) => name),
        ],
        allowed,
        storeRelationsLimit: storeConfig.retrieve?.storeRelationsLimit,
      },
    },
  }
}
