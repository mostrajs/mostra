import { isRecord } from "../../../../../shared/object/is-record"
import type {
  ShapeBlock,
  DocumentShape,
  MapBlock,
} from "../../types/document-shape"
import type { RegistryArea } from "../../../../area/admin-shared"
import { findShapeBlock } from "./find-shape-block"

/**
 * Rebuilds the given areas of a document or a block, each block mappedBlocks after its own areas.
 *
 * @param shape - Where the document has its blocks.
 * @param holder - The document or the block.
 * @param areas - The holder's areas.
 * @param parent - The block, or `null` for the document.
 * @param prefix - The holder's path with its trailing dot, empty for the document.
 * @param mapBlock - What each block becomes.
 * @returns The holder's areas that are lists, rebuilt, under their names.
 */
export const mapAreas = <Type extends ShapeBlock>(
  shape: DocumentShape<Type>,
  holder: Record<string, unknown>,
  areas: RegistryArea[],
  parent: Record<string, unknown> | null,
  prefix: string,
  mapBlock: MapBlock<Type>
): Record<string, unknown[]> => {
  const mappedAreas: Record<string, unknown[]> = {}

  for (const area of areas) {
    const blocks = holder[area.name]

    if (!Array.isArray(blocks)) {
      continue
    }

    const mappedBlocks: unknown[] = []

    for (const [index, block] of blocks.entries()) {
      // A body that breaks its shape may have anything here, which the schema reports.
      if (!isRecord(block)) {
        mappedBlocks.push(block)
        continue
      }

      const path = `${prefix}${area.name}.${index}`
      const type = findShapeBlock(shape.blocks, block.mostra_block_type)
      const blockAreas = mapAreas(
        shape,
        block,
        type?.areas ?? [],
        block,
        `${path}.`,
        mapBlock
      )
      const mappedBlock = mapBlock(
        { ...block, ...blockAreas },
        { path, area, type, parent }
      )

      if (mappedBlock !== null) {
        mappedBlocks.push(mappedBlock)
      }
    }

    mappedAreas[area.name] = mappedBlocks
  }

  return mappedAreas
}
