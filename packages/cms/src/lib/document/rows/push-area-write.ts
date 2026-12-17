import type { AreasWrite } from "../types/areas-write"
import type { RegistryArea } from "../../area/types/area"
import type { SubmittedBlock } from "../types/document-write"
import { findAreaRow } from "../utils/find-area-row"
import { formatAreaKey } from "./utils/format-area-key"
import { generateEntityId } from "@medusajs/framework/utils"
import { pushRow } from "./utils/push-row"
import { prepareBlockRow } from "./prepare-block-row"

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
  const { registry, write } = context
  const areaModel = registry.area!
  let areaId = findAreaRow(context.storedRows, area.name, parentId)?.id

  context.replaced.add(formatAreaKey(parentId, area.name))

  if (!areaId) {
    areaId = generateEntityId(undefined, areaModel.idPrefix)
    pushRow(write.create, areaModel.key, {
      id: areaId,
      mostra_name: area.name,
      mostra_parent_id: parentId,
      [context.ownerColumn]: context.documentId,
    })
  }

  for (const [rank, block] of blocks.entries()) {
    const { action, key, row } = prepareBlockRow(
      context,
      area,
      areaId,
      block,
      rank
    )
    const blockId = row.id as string

    if (action === "update") {
      context.keptIds.add(blockId)
    }

    pushRow(action === "create" ? context.blockCreates : write.update, key, row)

    for (const blockArea of registry.blocks[block.mostra_block_type].areas) {
      const held = block[blockArea.name]

      if (Array.isArray(held)) {
        pushAreaWrite(context, blockArea, blockId, held as SubmittedBlock[])
      }
    }
  }
}
