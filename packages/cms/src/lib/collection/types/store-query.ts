import type { BaseEntity, QueryConfig } from "@medusajs/framework/types"
import type { z } from "@medusajs/framework/zod"
/** A store route's query: its schema and its query config, as `validateAndTransformQuery` takes them. */
export type StoreRouteQuery = {
  schema: z.ZodType
  config: QueryConfig<BaseEntity>
}

/** The store routes' queries of a collection: its list and a single document. */
export type StoreQuery = {
  list: StoreRouteQuery
  retrieve: StoreRouteQuery
}
