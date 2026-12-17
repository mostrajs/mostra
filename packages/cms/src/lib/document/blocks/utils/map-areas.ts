import { isRecord } from "../../../../shared/object/is-record"
import type {
  ShapeBlock,
  DocumentShape,
  MapBlock,
} from "../../types/document-shape"
import type { RegistryArea } from "../../../area/types/area"
import { findShapeBlock } from "./find-shape-block"

/**
 * Rebuilds the given areas of a document or a block, each block mapped after its own areas.
 *
 * @param shape - Where the document holds its blocks.
 * @param holder - The document or the block.
 * @param areas - The holder's areas.
 * @param parent - The block, or `null` for the document.
 * @param prefix - The holder's path with its trailing dot, empty for the document.
 * @param mapBlock - What each block becomes.
 * @returns The areas the holder holds as lists, rebuilt, under their names.
 */
export const mapAreas = <Type extends ShapeBlock>(
  shape: DocumentShape<Type>,
  holder: Record<string, unknown>,
  areas: RegistryArea[],
  parent: Record<string, unknown> | null,
  prefix: string,
  mapBlock: MapBlock<Type>
): Record<string, unknown[]> =>
  Object.fromEntries(
    areas.flatMap((area) => {
      const blocks = holder[area.name]

      if (!Array.isArray(blocks)) {
        return []
      }

      const mapped = blocks.flatMap((block: unknown, index) => {
        // A body that breaks its shape may hold anything here, which the schema reports.
        if (!isRecord(block)) {
          return [block]
        }

        const path = `${prefix}${area.name}.${index}`
        const type = findShapeBlock(shape.blocks, block.mostra_block_type)
        const result = mapBlock(
          {
            ...block,
            ...mapAreas(
              shape,
              block,
              type?.areas ?? [],
              block,
              `${path}.`,
              mapBlock
            ),
          },
          { path, area, type, parent }
        )

        return result === null ? [] : [result]
      })

      return [[area.name, mapped]]
    })
  )
