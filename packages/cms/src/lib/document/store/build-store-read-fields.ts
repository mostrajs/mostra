import { AREA_ROW_FIELDS } from "../constants/tree-columns"
import { formatAreaBlockPath } from "../utils/format-area-block-path"
import type { StoreSelection } from "../types/store-selection"
import type { Registry } from "../../registry"
import type { RegistryCollection } from "../../collection"
import { hasSelectedAreas } from "./utils/has-selected-areas"
import { pushSelectedBlockColumns } from "./utils/push-selected-block-columns"

/**
 * Turns what the store answers of a document into the fields `query.graph` reads: the document's columns, the
 * ids of each `manyToMany` whose key of ids is selected, the columns selected of each relation's target, the
 * other paths as they are, and, when an area is selected, the area rows and each selected block type's relation with only the columns selected of it in any
 * area, and those that place it.
 *
 * Every area row of a document has the document's id, so the rows of a block's area come with the document's.
 * A block type no path names is not read, and its blocks are not in the tree.
 *
 * @param registry - The registry, which names each block type's relation.
 * @param collection - The document's collection, which names the relation of each key of ids.
 * @param selection - What the store answers.
 * @returns The fields.
 */
export const buildStoreReadFields = (
  registry: Registry,
  collection: Pick<RegistryCollection, "idsKeyRelations">,
  selection: StoreSelection
): string[] => {
  const columnFields = selection.columns.map((column) => {
    const relation = collection.idsKeyRelations[column]

    return relation ? `${relation}.id` : column
  })
  const relationFields = Object.entries(selection.relations).flatMap(
    ([relation, columns]) => columns.map((column) => `${relation}.${column}`)
  )
  const fields = [...columnFields, ...relationFields, ...selection.paths]
  const selectedBlockColumns = new Map<string, Set<string>>()

  if (hasSelectedAreas(selection)) {
    fields.push(...AREA_ROW_FIELDS)
  }

  for (const area of Object.values(selection.areas)) {
    pushSelectedBlockColumns(area, selectedBlockColumns)
  }

  for (const [slug, columns] of selectedBlockColumns) {
    const { relation } = registry.blocks[slug]

    for (const column of columns) {
      fields.push(formatAreaBlockPath(relation, column))
    }
  }

  // A key of ids and its relation's columns both read the relation's `id`.
  return [...new Set(fields)]
}
