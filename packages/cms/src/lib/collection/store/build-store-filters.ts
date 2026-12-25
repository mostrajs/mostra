import { type RegistryField, isArrayColumnField } from "../../field"
import type { RegistryCollection } from "../admin-shared/types/collection"
import { DocumentStatus } from "../admin-shared/constants/document-status"
import { FieldType } from "../../config"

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

/** The keys whose value is a list of filters, each built as the top level is. */
const COMBINING_KEYS = ["$and", "$or"]

/**
 * What a related document of a relation's filter must be, whatever the caller sends: published, and not
 * deleted, as Medusa turns off MikroORM's `autoJoinRefsForFilters` and the soft delete filter may not
 * reach a relation in the `where`.
 */
const RELATED_DOCUMENT_RULE = {
  mostra_status: DocumentStatus.PUBLISHED,
  deleted_at: null,
}

/** The fields and relations of a collection that its store filters read. */
type FilteredCollection = Pick<
  RegistryCollection,
  "fields" | "idsKeyRelations" | "relations"
>

/** Every collection the filters may reach, by slug. */
type FilteredCollections = Record<string, FilteredCollection>

/**
 * Finds a collection's relation by its name, never one of the prototype's keys.
 *
 * @param collection - The collection.
 * @param name - The filter's key.
 * @returns The relation, if the key names one.
 */
const findRelation = (collection: FilteredCollection, name: string) =>
  Object.prototype.hasOwnProperty.call(collection.relations, name)
    ? collection.relations[name]
    : undefined

/**
 * Builds the items of `$and` or `$or`, each as the top level is, without an item the schema emptied by
 * dropping its unknown keys: in `$or` an empty item would match every document.
 *
 * @param collections - Every collection, by slug.
 * @param slug - The slug of the collection the items filter.
 * @param combinedFilters - The items.
 * @returns The built items that hold a condition.
 */
const buildCombinedFilters = (
  collections: FilteredCollections,
  slug: string,
  combinedFilters: Record<string, unknown>[]
): Record<string, unknown>[] =>
  combinedFilters
    .map((item) => buildStoreFilters(collections, slug, item))
    .filter((item) => Object.keys(item).length)

/**
 * Builds the condition of a relation's object: the target's own filters, then `RELATED_DOCUMENT_RULE` over
 * the caller's value.
 *
 * @param collections - Every collection, by slug.
 * @param target - The slug of the relation's target.
 * @param relationFilter - The relation's object.
 * @returns The condition.
 */
const buildRelationCondition = (
  collections: FilteredCollections,
  target: string,
  relationFilter: Record<string, unknown>
): Record<string, unknown> => ({
  ...buildStoreFilters(collections, target, relationFilter),
  ...RELATED_DOCUMENT_RULE,
})

/**
 * Builds one filter's key and condition: each item of `$and` and `$or` built as the top level is, a
 * relation's object through `buildRelationCondition`, and a filterable field's values in its operator
 * through `buildFieldCondition`. Anything else passes as it is.
 *
 * @param collections - Every collection, by slug.
 * @param slug - The slug of the collection the filter is of.
 * @param key - The filter's key.
 * @param value - The filter's value.
 * @returns The key the condition goes under, and the condition.
 */
const buildFilterEntry = (
  collections: FilteredCollections,
  slug: string,
  key: string,
  value: unknown
): [string, unknown] => {
  if (COMBINING_KEYS.includes(key) && Array.isArray(value)) {
    return [key, buildCombinedFilters(collections, slug, value)]
  }

  const collection = collections[slug]
  const relation = findRelation(collection, key)

  if (relation && isOperatorValue(value)) {
    const condition = buildRelationCondition(
      collections,
      relation.collection,
      value as Record<string, unknown>
    )

    return [key, condition]
  }

  const field = collection.fields.find(
    ({ name, store }) => name === key && store?.filterable
  )

  if (!field || field.kind === FieldType.BOOLEAN || isOperatorValue(value)) {
    return [key, value]
  }

  const values = Array.isArray(value) ? value : [value]

  return buildFieldCondition(field, collection.idsKeyRelations[key], values)
}

/**
 * Tells whether a built filter holds a condition: `$and` or `$or` with no item left holds none.
 *
 * @param entry - The filter's key and condition.
 * @returns Whether the filter goes to Query.
 */
const hasCondition = ([key, condition]: [string, unknown]): boolean =>
  !(
    COMBINING_KEYS.includes(key) &&
    Array.isArray(condition) &&
    !condition.length
  )

/**
 * Builds the filters from their entries. A key that a second entry takes, such as `tags` from `tag_ids`
 * and from the relation's object, goes into `$and` with the second condition, so both apply.
 *
 * @param entries - The filters' keys and conditions.
 * @returns The filters.
 */
const buildFiltersFromEntries = (
  entries: [string, unknown][]
): Record<string, unknown> => {
  const filters: Record<string, unknown> = {}
  const repeated: Record<string, unknown>[] = []

  for (const [key, condition] of entries) {
    if (Object.prototype.hasOwnProperty.call(filters, key)) {
      repeated.push({ [key]: condition })
      continue
    }

    filters[key] = condition
  }

  if (repeated.length) {
    const existingAnd = (filters.$and ?? []) as Record<string, unknown>[]

    filters.$and = [...existingAnd, ...repeated]
  }

  return filters
}

/**
 * Builds the Query filters of a list from the values of its filterable fields, one value or a list, so
 * a document matches when it holds any of them. A boolean passes as it is, and so does an object, an
 * operator of the caller's own such as a date's `{ $gte }`, and the value of a key that is no filterable
 * field. Each item of `$and` and `$or` is built the same way, and an empty one is left out. A relation's
 * object is built with its target's filters, its related documents published and not deleted.
 *
 * @param collections - Every collection, by slug, which a relation's object reaches.
 * @param slug - The slug of the collection the list is of.
 * @param filters - The values by field, as the store's list route validated them.
 * @returns The filters `query.graph` takes.
 */
export const buildStoreFilters = (
  collections: FilteredCollections,
  slug: string,
  filters: Record<string, unknown> = {}
): Record<string, unknown> => {
  const entries = Object.entries(filters)
    .map(([key, value]) => buildFilterEntry(collections, slug, key, value))
    .filter(hasCondition)

  return buildFiltersFromEntries(entries)
}
