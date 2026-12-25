import { productValidators } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { RegistryField } from "../../field"
import { FieldType } from "../../config"

/**
 * A filter's text value: one non-empty value, or a list of them, which matches any. A comma splits
 * nothing, as a value may hold one.
 */
const TEXT_VALUES_FILTER = z
  .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
  .transform((value) => (Array.isArray(value) ? value : [value]))

/**
 * A date filter's value: a date or a date and time in ISO 8601, so a malformed one answers 400 rather
 * than reaching the database.
 */
const DATE_VALUE = z.union([z.iso.date(), z.iso.datetime({ offset: true })])

/** A date filter's value, or a list of them, which matches any. */
const DATE_VALUES = z.union([DATE_VALUE, z.array(DATE_VALUE)])

/**
 * The operators a date filter takes: the comparisons of Medusa's `createOperatorMap`, without its text
 * operators such as `$like`, which a date column cannot take. The object is strict, so any other
 * operator answers 400 rather than being dropped or reaching the database.
 */
const DATE_OPERATORS = z.strictObject({
  $eq: DATE_VALUES.optional(),
  $ne: DATE_VALUES.optional(),
  $in: z.array(DATE_VALUE).optional(),
  $nin: z.array(DATE_VALUE).optional(),
  $gt: DATE_VALUE.optional(),
  $gte: DATE_VALUE.optional(),
  $lt: DATE_VALUE.optional(),
  $lte: DATE_VALUE.optional(),
})

/** A date filter: a value, a list, or an object of operators such as `{ $gte, $lt }`. */
const DATE_FILTER = z.union([DATE_VALUES, DATE_OPERATORS])

/**
 * Builds the schema of a list's filter on a field, the Admin's and the store's alike: a boolean read
 * with Medusa's `booleanString`, a date as a value, a list or an object of comparison operators such
 * as `{ $gte, $lt }`, and any other field's one value or several, read as a list.
 *
 * @param field - The field.
 * @returns The filter's schema.
 */
export const buildFieldFilter = ({ kind }: Pick<RegistryField, "kind">) => {
  if (kind === FieldType.BOOLEAN) {
    return productValidators.booleanString()
  }

  if (kind === FieldType.DATE) {
    return DATE_FILTER
  }

  return TEXT_VALUES_FILTER
}
