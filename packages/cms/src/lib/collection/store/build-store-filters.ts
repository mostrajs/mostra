import type { RegistryField } from "../../field/types/field"
import { isArrayColumnField } from "../../field/utils/is-array-column-field"
import type { RegistryCollection } from "../types/collection"

/**
 * Tells whether a filter's value is an operator of the caller's own, an object such as
 * `{ $ne: "draft" }`, which passes as it is.
 *
 * @param value - The filter's value.
 * @returns Whether the value is an object that is no list.
 */
const isOperatorValue = (value: unknown): boolean =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * Builds the condition of a filter on a field from its values, in the operator the field's kind takes:
 * `{ <relation>: { id: { $in } } }` for a `manyToMany`, its key replaced by its relation, `$overlap` for
 * an array column, and `$in` for a field of one value.
 *
 * @param field - The filterable field.
 * @param relation - The `manyToMany` the field's key of ids goes through, if it is one.
 * @param values - The values, one of which a document must hold.
 * @returns The key the condition goes under, and the condition.
 */
const buildFieldCondition = (
  field: RegistryField,
  relation: string | undefined,
  values: unknown[]
): [string, unknown] => {
  if (relation) {
    return [relation, { id: { $in: values } }]
  }

  if (isArrayColumnField(field)) {
    return [field.name, { $overlap: values }]
  }

  return [field.name, { $in: values }]
}

/**
 * Builds the Query filters of a list from the values of its filterable fields, one value or a list, so
 * a document matches when it holds any of them. A boolean passes as it is, and so does an object, an
 * operator of the caller's own, and the value of a key that is no filterable field.
 *
 * @param collection - The collection's fields and the relations of its keys of ids.
 * @param filters - The values by field, as the store's list route validated them.
 * @returns The filters `query.graph` takes.
 */
export const buildStoreFilters = (
  collection: Pick<RegistryCollection, "fields" | "idsKeyRelations">,
  filters: Record<string, unknown> = {}
): Record<string, unknown> => {
  const storeFilters: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(filters)) {
    const field = collection.fields.find(
      ({ name, store }) => name === key && store?.filterable
    )

    if (!field || field.kind === "boolean" || isOperatorValue(value)) {
      storeFilters[key] = value
      continue
    }

    const values = Array.isArray(value) ? value : [value]
    const [name, condition] = buildFieldCondition(
      field,
      collection.idsKeyRelations[key],
      values
    )

    storeFilters[name] = condition
  }

  return storeFilters
}
