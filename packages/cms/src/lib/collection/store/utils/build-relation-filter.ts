import { applyAndAndOrOperators } from "@medusajs/medusa/api/utils/common-validators/common"
import { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../../field/types/field"
import { buildFieldFilters } from "./build-field-filters"

/**
 * A related document's `id` in a filter: `$exists: true` only, from the query's text or as a boolean, so
 * `?recipes[id][$exists]=true` keeps the documents with at least one related document. Any other value
 * answers 400.
 */
const ID_EXISTS = z.object({
  $exists: z
    .union([z.literal(true), z.literal("true")])
    .transform(() => true as const),
})

/**
 * Builds the schema of a relation's object in a store list's filters: `id` with `$exists: true`, the
 * target's filterable fields, and `$and` and `$or` of them, through Medusa's `applyAndAndOrOperators`. It
 * is a plain object, so an unknown key inside it is dropped, as Medusa's product list drops one in
 * `variants`.
 *
 * @param fields - The target's fields a relation's filter takes, from `listRelationFilters`.
 * @returns The schema.
 */
export const buildRelationFilter = (fields: RegistryField[]) =>
  applyAndAndOrOperators(
    z.object({ id: ID_EXISTS.optional(), ...buildFieldFilters(fields) })
  )
