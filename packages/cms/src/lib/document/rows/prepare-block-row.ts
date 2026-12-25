import type { AreasWrite } from "../types/areas-write"
import { isAllowedInArea, type RegistryArea } from "../../area"
import type { SubmittedBlock } from "../admin-shared/types/document-write"
import { prepareBlockValues } from "./prepare-block-values"
import { isStoredBlock } from "./utils/is-stored-block"
import { generateEntityId } from "@medusajs/framework/utils"
import { BlockRowAction } from "../constants/block-row-action"

/** How one submitted block is written: created, or updated in place. */
type BlockRowWrite = {
  action: BlockRowAction
  serviceKey: string
  row: Record<string, unknown>
}

/**
 * Decides how one submitted block's row is written. A block whose id and type match a stored block of the
 * document, at any depth, is updated with its values, its position as `mostra_rank` and its area. A stale
 * block has no values, so only its `mostra_rank` is updated. It keeps its area, as a stale block is accepted
 * only where it is stored. Any other block is new, with an id from its model's prefix, so a changed type
 * makes a new block. Its areas are no columns, and are left out.
 *
 * @param areasWrite - The write so far, with the stored blocks.
 * @param area - The area the block is submitted in.
 * @param areaId - The id of that area's row.
 * @param block - The submitted block.
 * @param rank - The block's position in its area.
 * @returns The call the block needs.
 */
export const prepareBlockRow = (
  { registry, storedBlocks }: AreasWrite,
  area: RegistryArea,
  areaId: string,
  block: SubmittedBlock,
  rank: number
): BlockRowWrite => {
  const { id, mostra_block_type } = block
  const type = registry.blocks[mostra_block_type]
  const serviceKey = type.key
  const columnValues = prepareBlockValues(type, block)
  const storedBlock = id === undefined ? undefined : storedBlocks.get(id)

  if (!storedBlock || !isStoredBlock(block, storedBlock.block)) {
    return {
      action: BlockRowAction.CREATE,
      serviceKey,
      row: {
        id: generateEntityId(undefined, type.idPrefix),
        ...columnValues,
        mostra_rank: rank,
        mostra_area_id: areaId,
      },
    }
  }

  if (!isAllowedInArea(area, mostra_block_type)) {
    return {
      action: BlockRowAction.UPDATE,
      serviceKey,
      row: { id, mostra_rank: rank },
    }
  }

  return {
    action: BlockRowAction.UPDATE,
    serviceKey,
    row: { id, ...columnValues, mostra_rank: rank, mostra_area_id: areaId },
  }
}
