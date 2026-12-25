import type { RegistryBlock } from "../../../block"
import type { AreasWrite } from "../../types/areas-write"
import type { PlacedBlock } from "../../admin-shared/types/document-shape"
import { formatAreaKey } from "./format-area-key"

/** A stored block a save removes, with its model's service key. */
type RemovedBlock = { serviceKey: string; id: string }

/**
 * Lists the stored blocks a save removes: those of a replaced area that the body no longer has, and those
 * under a removed block. A block the body moved elsewhere is kept. One pass is enough, as a block is listed
 * before the blocks of its areas.
 *
 * @param areasWrite - The write, with the kept blocks and the replaced areas.
 * @param storedPlacedBlocks - The document's stored blocks, in the order `listDocumentBlocks` lists them.
 * @returns The removed blocks, in the same order.
 */
export const listRemovedBlocks = (
  { keptBlockIds, replacedAreaKeys }: AreasWrite,
  storedPlacedBlocks: PlacedBlock<RegistryBlock>[]
): RemovedBlock[] => {
  const removed: RemovedBlock[] = []
  const removedIds = new Set<string>()

  for (const { block, area, parent, type } of storedPlacedBlocks) {
    const id = block.id as string
    const parentId = (parent?.id as string | undefined) ?? null
    const isAreaReplaced = replacedAreaKeys.has(
      formatAreaKey(parentId, area.name)
    )
    const isParentRemoved = parentId !== null && removedIds.has(parentId)
    const isPlaceGone = isAreaReplaced || isParentRemoved

    if (type && isPlaceGone && !keptBlockIds.has(id)) {
      removedIds.add(id)
      removed.push({ serviceKey: type.key, id })
    }
  }

  return removed
}
