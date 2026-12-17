import { AREA_ROW_FIELDS } from "../constants/tree-columns"
import type { StoreSelection } from "../types/store-selection"
import type { Registry } from "../../registry/types/registry"
import { hasSelectedAreas } from "./utils/has-selected-areas"
import { pushBlockColumns } from "./utils/push-block-columns"

/**
 * Turns what the store answers of a document into the fields `query.graph` reads: the document's
 * columns, the other paths as they are, and, when an area is selected, the area rows and each selected
 * block type's relation with only the columns selected of it, wherever it sits, and those that place it.
 *
 * Every area row of a document points at it, so the rows of a block's area come with the document's; a block
 * type no path names is not read, and its blocks are not in the tree.
 *
 * @param registry - The registry, which names each block type's relation.
 * @param selection - What the store answers.
 * @returns The fields.
 */
export const buildStoreReadFields = (
  registry: Registry,
  selection: StoreSelection
): string[] => {
  const columns = new Map<string, Set<string>>()

  Object.values(selection.areas).forEach((area) =>
    pushBlockColumns(area, columns)
  )

  return [
    ...selection.columns,
    ...selection.paths,
    ...(hasSelectedAreas(selection) ? AREA_ROW_FIELDS : []),
    ...[...columns].flatMap(([slug, fields]) =>
      [...fields].map(
        (field) => `mostra_areas.${registry.blocks[slug].relation}.${field}`
      )
    ),
  ]
}
