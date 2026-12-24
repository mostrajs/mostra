import type { RegistryField } from "../../field"
import type { PreparedCollection } from "../admin-shared/types/collection"

/** What `listRelationFilters` reads of each collection. */
type FilteredTarget = Pick<
  PreparedCollection,
  "inStore" | "fields" | "idsKeyRelations"
>

/**
 * Lists the fields of a relation's target that its filter takes: those the target marks filterable, but
 * its keys of a `manyToMany`, whose ids sit one more relation down.
 *
 * @param target - The relation's target.
 * @returns The fields.
 */
const listTargetFilters = (target: FilteredTarget): RegistryField[] =>
  target.fields.filter(
    ({ name, store }) => store?.filterable && !(name in target.idsKeyRelations)
  )

/**
 * Lists, by the relation's name, the target's fields a store list's filter of each relation of a
 * collection takes, through `listTargetFilters`. A relation to a collection with `store: false` is left
 * out, so a filter cannot reach its documents.
 *
 * @param relations - The collection's relations to registered collections.
 * @param collections - Every collection, by slug.
 * @returns The fields of each relation's filter.
 */
export const listRelationFilters = (
  relations: PreparedCollection["relations"],
  collections: Record<string, FilteredTarget>
): Record<string, RegistryField[]> => {
  const filters: Record<string, RegistryField[]> = {}

  for (const [name, { target }] of Object.entries(relations)) {
    const collection = collections[target]

    if (collection.inStore) {
      filters[name] = listTargetFilters(collection)
    }
  }

  return filters
}
