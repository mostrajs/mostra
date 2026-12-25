import type { Registry } from "../../registry"
import type {
  DocumentAreaRow,
  DocumentAreas,
  DocumentBlock,
} from "../types/document-areas"
import { isAllowedInArea, type RegistryArea } from "../../area"
import { listAreaRowBlocks } from "./utils/list-area-row-blocks"
import { findAreaRow } from "../utils/find-area-row"

/**
 * Builds the areas of one block, each under its name. A block whose areas would be past `maxDepth` gets none.
 *
 * @param registry - The resolved registry.
 * @param rows - Every area row of the document.
 * @param block - The block.
 * @param level - The level of the block's areas: a document's own areas are level 1.
 * @returns The block's areas.
 */
const buildBlockAreas = (
  registry: Registry,
  rows: DocumentAreaRow[],
  block: DocumentBlock,
  level: number
): DocumentAreas => {
  const blockAreas: DocumentAreas = {}

  // A level past maxDepth is never written, so a deeper row is not read either.
  if (level > registry.maxDepth) {
    return blockAreas
  }

  for (const area of registry.blocks[block.mostra_block_type].areas) {
    const row = findAreaRow(rows, area.name, block.id)

    blockAreas[area.name] = buildAreaBlocks(registry, rows, area, row, level)
  }

  return blockAreas
}

/**
 * Builds the blocks of one area: ordered, typed, a block its area no longer allows marked
 * `mostra_allowed: false`, and each block with its type's areas under their names, read from the area rows
 * whose `mostra_parent_id` is its id, down to `maxDepth`.
 *
 * @param registry - The resolved registry.
 * @param rows - Every area row of the document.
 * @param area - The area.
 * @param row - Its row, or nothing when it has none yet.
 * @param level - Its level: a document's own areas are level 1.
 * @returns The blocks in order.
 */
export const buildAreaBlocks = (
  registry: Registry,
  rows: DocumentAreaRow[],
  area: RegistryArea,
  row: DocumentAreaRow | undefined,
  level: number
): DocumentBlock[] => {
  if (!row) {
    return []
  }

  return listAreaRowBlocks(registry, row).map((block) => {
    const blockAreas = buildBlockAreas(registry, rows, block, level + 1)
    const blockWithAreas: DocumentBlock = { ...block, ...blockAreas }

    if (!isAllowedInArea(area, block.mostra_block_type)) {
      blockWithAreas.mostra_allowed = false
    }

    return blockWithAreas
  })
}
