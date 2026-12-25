import type { RegistryCollection } from "../../collection"
import type { Registry } from "../../registry"
import type { DocumentAreaRow, StoredBlockRow } from "../types/document-areas"
import type { RowIds } from "../admin-shared/types/document-write"
import { listAreaRows } from "../utils/list-area-rows"

/**
 * Lists the ids of the blocks of one type in every area row of a document.
 *
 * @param areaRows - The area rows, with their block rows under each type's relation.
 * @param relation - The relation of the block type.
 * @returns The ids.
 */
const listBlockIds = (
  areaRows: DocumentAreaRow[],
  relation: string
): string[] =>
  areaRows
    .flatMap((areaRow) => (areaRow[relation] ?? []) as StoredBlockRow[])
    .map(({ id }) => id)

/**
 * Lists the ids of the live rows of a document per model: the document, its area rows and its blocks of every
 * configured type. A model without live rows is listed with no ids.
 *
 * The blocks come from the area rows as stored, not from the areas of the config. So the blocks of an area
 * removed from the config and those past `maxDepth` are listed too. When the config gives the collection no
 * areas, only the document is listed, as its area rows cannot be read.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param document - The document, with its area rows under `mostra_areas` and their blocks under each block
 * type's relation, or nothing when it is no longer live.
 * @returns The ids per model, parents first.
 */
export const listLiveRowIds = (
  registry: Registry,
  collection: RegistryCollection,
  document: Record<string, unknown> | undefined
): RowIds => {
  const documentIds = document ? [document.id as string] : []
  const live: RowIds = [{ serviceKey: collection.key, ids: documentIds }]

  if (!registry.areaModel || !collection.areas.length) {
    return live
  }

  const areaRows = listAreaRows(document)
  const areaIds = areaRows.map(({ id }) => id)

  live.push({ serviceKey: registry.areaModel.key, ids: areaIds })

  for (const { key, relation } of Object.values(registry.blocks)) {
    const blockIds = listBlockIds(areaRows, relation)

    live.push({ serviceKey: key, ids: blockIds })
  }

  return live
}
