import type { RegistryField } from "../../field"
import type { PreparedCollection } from "../admin-shared/types/collection"

/** What `listRelationFilterFields` reads of each collection. */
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
const listTargetFilterFields = (target: FilteredTarget): RegistryField[] =>
  target.fields.filter(
    ({ name, store }) => store?.filterable && !(name in target.idsKeyRelations)
  )

/**
 * Lists, by the relation's name, the target's fields a store list's filter of each relation of a
 * collection takes, through `listTargetFilterFields`. A relation to a collection with `store: false` is
 * left out, so a filter cannot reach its documents.
 *
 * @param relations - The collection's relations to registered collections.
 * @param collections - Every collection, by slug.
 * @returns The fields of each relation's filter.
 */
export const listRelationFilterFields = (
  relations: PreparedCollection["relations"],
  collections: Record<string, FilteredTarget>
): Record<string, RegistryField[]> => {
  const relationFilterFields: Record<string, RegistryField[]> = {}

  for (const [name, relation] of Object.entries(relations)) {
    const targetCollection = collections[relation.collection]

    if (targetCollection.inStore) {
      relationFilterFields[name] = listTargetFilterFields(targetCollection)
    }
  }

  return relationFilterFields
}
