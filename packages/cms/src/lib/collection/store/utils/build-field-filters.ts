import type { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../../field/types/field"
import { buildFieldFilter } from "../../utils/build-field-filter"

/**
 * Builds the optional filter of each field, by the field's name, through `buildFieldFilter`.
 *
 * @param fields - The filterable fields.
 * @returns The filters' schemas.
 */
export const buildFieldFilters = (
  fields: RegistryField[]
): Record<string, z.ZodOptional> =>
  Object.fromEntries(
    fields.map((field) => [field.name, buildFieldFilter(field).optional()])
  )
