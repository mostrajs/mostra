import type { BaseEntity, QueryConfig } from "@medusajs/framework/types"
import type { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../../field/admin-shared"
import type { RegistryArea } from "../../../area/admin-shared"
import type { RegistryBlock } from "../../../block/admin-shared"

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

/** A collection's columns the store answers, from `buildStoreColumns`. */
export type StoreColumns = {
  /** What the store answers when `fields` is left out. */
  defaults: string[]
  /** What a client may name in `fields`: the defaults and the authorship. */
  allowed: string[]
}

/** What `prepareStoreQuery` reads of a collection and the registry. */
export type StoreQueryInput = {
  /** The collection's fields, each with whether the store leaves it out. */
  fields: RegistryField[]
  /** The collection's columns the store answers, from `buildStoreColumns`. */
  storeColumns: StoreColumns
  /** The collection's areas, with the block types each allows. */
  areas: RegistryArea[]
  /** The registry's block types, by slug, with their fields and areas. */
  blocks: Record<string, Pick<RegistryBlock, "slug" | "fields" | "areas">>
  /** How many levels of areas a document nests: its own areas are level 1. */
  maxDepth: number
  /**
   * The target's fields each relation's filter takes, by the relation's name, from
   * `listRelationFilterFields`; a relation to a collection with `store: false` has none.
   */
  relationFilterFields: Record<string, RegistryField[]>
}
