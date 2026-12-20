import type { AreasWrite } from "../types/areas-write"
import type { RegistryArea } from "../../area"
import type { SubmittedBlock } from "../admin-shared/types/document-write"
import { addBlockRow } from "./add-block-row"
import { addAreaRow } from "./utils/add-area-row"
import { formatAreaKey } from "./utils/format-area-key"

/**
 * Adds to the write each area of a block that the body has, with the blocks in it.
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
 * Adds one area of the body to the write. Its row is created when the document or the block has none of that
 * name yet. Each block is created or updated, and then each of its areas the body has, a level deeper.
 *
 * @param context - The write so far.
 * @param area - The area.
 * @param parentId - The id of the block with the area, or `null` for a document's own area.
 * @param blocks - The blocks the body has in it.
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
