import { createOperatorMap } from "@medusajs/medusa/api/utils/validators"
import { productValidators } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../field/types/field"

/**
 * A filter's text value: one non-empty value, or a list of them, which matches any. A comma splits
 * nothing, as a value may hold one.
 */
const VALUES_FILTER = z
  .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
  .transform((value) => (Array.isArray(value) ? value : [value]))

/**
 * A date filter's value: a date or a date and time in ISO 8601, so a malformed one answers 400 rather
 * than reaching the database.
 */
const DATE_VALUE = z.union([z.iso.date(), z.iso.datetime({ offset: true })])

/**
 * Builds the schema of a list's filter on a field, the Admin's and the store's alike: a boolean read
 * with Medusa's `booleanString`, a date through Medusa's `createOperatorMap`, a value, a list or an
 * object of operators such as `{ $gte, $lt }`, and any other field's one value or several, read as a
 * list.
 *
 * @param field - The field.
 * @returns The filter's schema.
 */
export const buildFieldFilter = ({ kind }: Pick<RegistryField, "kind">) => {
  if (kind === "boolean") {
    return productValidators.booleanString()
  }

  if (kind === "date") {
    return createOperatorMap(DATE_VALUE)
  }

  return VALUES_FILTER
}
