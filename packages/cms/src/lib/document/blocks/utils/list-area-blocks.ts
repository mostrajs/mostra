import { isRecord } from "../../../../shared/object/is-record"
import type {
  ShapeBlock,
  DocumentShape,
  PlacedBlock,
} from "../../types/document-shape"
import type { RegistryArea } from "../../../area/types/area"
import { findShapeBlock } from "./find-shape-block"

/**
 * Lists the blocks the given areas of a document or a block hold, each followed by the blocks of its
 * own areas.
 *
 * @param shape - Where the document holds its blocks.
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
): PlacedBlock<Type>[] =>
  areas.flatMap((area) => {
    const blocks = holder[area.name]

    if (!Array.isArray(blocks)) {
      return []
    }

    return blocks.flatMap((block: unknown, index) => {
      // A body that breaks its shape may hold anything here, which the schema reports.
      if (!isRecord(block)) {
        return []
      }

      const path = `${prefix}${area.name}.${index}`
      const type = findShapeBlock(shape.blocks, block.mostra_block_type)

      return [
        { block, path, area, type, parent },
        ...listAreaBlocks(shape, block, type?.areas ?? [], block, `${path}.`),
      ]
    })
  })
