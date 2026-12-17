import type { Registry } from "../../registry/types/registry"
import type { DocumentAreaRow, DocumentBlock } from "../types/document-areas"
import type { RegistryArea } from "../../area/types/area"
import { listAreaRowBlocks } from "./utils/list-area-row-blocks"
import { findAreaRow } from "../utils/find-area-row"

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
): DocumentBlock[] =>
  (row ? listAreaRowBlocks(registry, row) : []).map((block) => {
    // A level past maxDepth is never written, so a deeper row is not read either.
    const blockAreas =
      level < registry.maxDepth
        ? registry.blocks[block.mostra_block_type].areas
        : []
    const built: DocumentBlock = {
      ...block,
      ...Object.fromEntries(
        blockAreas.map((blockArea) => [
          blockArea.name,
          buildAreaBlocks(
            registry,
            rows,
            blockArea,
            findAreaRow(rows, blockArea.name, block.id),
            level + 1
          ),
        ])
      ),
    }

    return area.blocks.includes(block.mostra_block_type)
      ? built
      : { ...built, mostra_allowed: false }
  })
