import type { RegistryArea } from "../../area"
import type { AreasWrite } from "../types/areas-write"
import type { SubmittedBlock } from "../admin-shared/types/document-write"
import { prepareBlockRow } from "./prepare-block-row"
import { pushRow } from "./utils/push-row"
import { BlockRowAction } from "../constants/block-row-action"

/**
 * Adds the row of a submitted block to the write: to the updates when the document stores the block, which
 * is then kept, and to the creates when it is new.
 *
 * @param areasWrite - The write so far.
 * @param area - The area the block is submitted in.
 * @param areaId - The id of that area's row.
 * @param block - The submitted block.
 * @param rank - The block's position in its area.
 * @returns The block's id, a new one for a new block.
 */
export const addBlockRow = (
  areasWrite: AreasWrite,
  area: RegistryArea,
  areaId: string,
  block: SubmittedBlock,
  rank: number
): string => {
  const { action, serviceKey, row } = prepareBlockRow(
    areasWrite,
    area,
    areaId,
    block,
    rank
  )
  const blockId = row.id as string

  if (action === BlockRowAction.CREATE) {
    pushRow(areasWrite.blockCreates, serviceKey, row)
  } else {
    areasWrite.keptBlockIds.add(blockId)
    pushRow(areasWrite.write.update, serviceKey, row)
  }

  return blockId
}
