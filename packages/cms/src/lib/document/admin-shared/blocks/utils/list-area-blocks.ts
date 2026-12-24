import { isRecord } from "../../../../../shared/object/is-record"
import type {
  ShapeBlock,
  DocumentShape,
  PlacedBlock,
} from "../../types/document-shape"
import type { RegistryArea } from "../../../../area/admin-shared"
import { findShapeBlock } from "./find-shape-block"

/**
 * Lists the blocks in the given areas of a document or a block, each followed by the blocks of its own areas.
 *
 * @param shape - Where the document has its blocks.
 * @param holder - The document or the block.
 * @param areas - The holder's areas.
 * @param parent - The block, or `null` for the document.
 * @param prefix - The holder's path with its trailing dot, empty for the document.
 * @returns The blocks with their places.
 */
export const listAreaBlocks = <Type extends ShapeBlock>(
  shape: DocumentShape<Type>,
  holder: Record<string, unknown>,
  areas: RegistryArea[],
  parent: Record<string, unknown> | null,
  prefix: string
): PlacedBlock<Type>[] => {
  const placedBlocks: PlacedBlock<Type>[] = []

  for (const area of areas) {
    const blocks = holder[area.name]

    if (!Array.isArray(blocks)) {
      continue
    }

    for (const [index, block] of blocks.entries()) {
      // A body that breaks its shape may have anything here, which the schema reports.
      if (!isRecord(block)) {
        continue
      }

      const path = `${prefix}${area.name}.${index}`
      const type = findShapeBlock(shape.blocks, block.mostra_block_type)
      const blockAreas = type?.areas ?? []
      const nestedBlocks = listAreaBlocks(
        shape,
        block,
        blockAreas,
        block,
        `${path}.`
      )

      placedBlocks.push({ block, path, area, type, parent }, ...nestedBlocks)
    }
  }

  return placedBlocks
}
