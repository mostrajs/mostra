import type { AreasWrite } from "../types/areas-write"
import type { RegistryArea } from "../../area/types/area"
import type { SubmittedBlock } from "../types/document-write"
import { addBlockRow } from "./add-block-row"
import { addAreaRow } from "./utils/add-area-row"
import { formatAreaKey } from "./utils/format-area-key"

/**
 * Adds to the write each area of a block that the body holds, with the blocks in it.
 *
 * @param context - The write so far.
 * @param block - The submitted block.
 * @param blockId - The id of the block's row.
 */
const pushBlockAreasWrite = (
  context: AreasWrite,
  block: SubmittedBlock,
  blockId: string
): void => {
  const { areas } = context.registry.blocks[block.mostra_block_type]

  for (const area of areas) {
    const held = block[area.name]

    if (Array.isArray(held)) {
      pushAreaWrite(context, area, blockId, held as SubmittedBlock[])
    }
  }
}

/**
 * Writes one area the body holds: its row created when none is stored for that holder and
 * name, and each block created or updated, then each block's areas the body holds, a level deeper.
 *
 * @param context - The write so far.
 * @param area - The area.
 * @param parentId - The id of the block holding the area, or `null` for a document's own area.
 * @param blocks - The blocks the body holds in it.
 */
export const pushAreaWrite = (
  context: AreasWrite,
  area: RegistryArea,
  parentId: string | null,
  blocks: SubmittedBlock[]
): void => {
  const areaId = addAreaRow(context, area, parentId)

  context.replaced.add(formatAreaKey(parentId, area.name))

  for (const [rank, block] of blocks.entries()) {
    const blockId = addBlockRow(context, area, areaId, block, rank)

    pushBlockAreasWrite(context, block, blockId)
  }
}
