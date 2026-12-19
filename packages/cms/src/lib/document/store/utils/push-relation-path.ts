import { DOCUMENT_STORE_COLUMNS } from "../../../collection/constants/document-columns"
import type { RegistryCollection } from "../../../collection/types/collection"
import type { Registry } from "../../../registry/types/registry"

/**
 * Leaves a target's keys of ids out of its columns, as their ids sit one more relation down.
 *
 * @param target - The relation's target collection.
 * @param columns - Its default or allowed store columns.
 * @returns The columns a related document answers.
 */
const omitIdsKeys = (target: RegistryCollection, columns: string[]): string[] =>
  columns.filter((column) => !(column in target.idsKeyRelations))

/**
 * Lists the columns of the target a path below a relation selects: nothing selects the columns the store
 * answers of a related document by default, one allowed column selects it beside `id`, `mostra_status`,
 * `mostra_published_at` and `updated_at`. Any other path selects none: one deeper than a column, one to a
 * column the store does not answer, such as a hidden field or an area, and any path to a target out of the
 * store.
 *
 * @param target - The relation's target collection.
 * @param segments - The path's segments below the relation.
 * @returns The columns, none for a path left out.
 */
const listPathColumns = (
  target: RegistryCollection,
  segments: string[]
): string[] => {
  if (!target.store) {
    return []
  }

  const [column, ...rest] = segments

  if (column === undefined) {
    return omitIdsKeys(target, target.storeColumns.defaults)
  }

  const allowed = omitIdsKeys(target, target.storeColumns.allowed)

  if (rest.length || !allowed.includes(column)) {
    return []
  }

  return [...DOCUMENT_STORE_COLUMNS, column]
}

/**
 * Adds the path below a relation to a registered collection to the selection's relations, as
 * `listPathColumns` reads it. A path that selects no column adds no relation.
 *
 * @param registry - The registry.
 * @param relations - The selection's relations, which this fills.
 * @param name - The relation's name.
 * @param target - The slug of the collection it points at.
 * @param segments - The path's segments below the relation.
 */
export const pushRelationPath = (
  registry: Registry,
  relations: Record<string, string[]>,
  name: string,
  target: string,
  segments: string[]
): void => {
  const columns = listPathColumns(registry.collections[target], segments)

  if (columns.length) {
    relations[name] = [...new Set([...(relations[name] ?? []), ...columns])]
  }
}
