import type { AreasWrite } from "../types/areas-write"
import type { PlacedBlock } from "../types/document-shape"
import type { RegistryBlock } from "../../block/types/block"
import { formatAreaKey } from "./utils/format-area-key"
import { pushDeletedId } from "./utils/push-deleted-id"

/**
 * Adds to the delete calls each stored block the save removes, with everything it held: a block of an
 * area the body replaced that the body no longer carries, and every block under a removed
 * one, then the area rows of the removed blocks' areas. A block the body moved elsewhere stays, with
 * what it holds. One pass is enough, as a block is listed before the blocks of its areas; area rows
 * come last, so their cascade finds no block still live to soft-delete twice.
 *
 * @param context - The write, with the kept blocks and the replaced areas.
 * @param stored - The document's stored blocks, in the order `listDocumentBlocks` lists them.
 */
export const pushRemovedBlockDeletes = (
  context: AreasWrite,
  stored: PlacedBlock<RegistryBlock>[]
): void => {
  const { registry, write, keptIds, replaced } = context
  const removedIds = new Set<string>()

  for (const { block, area, parent, type } of stored) {
    const id = block.id as string
    const parentId = (parent?.id as string | undefined) ?? null
    const removed =
      !keptIds.has(id) &&
      (replaced.has(formatAreaKey(parentId, area.name)) ||
        (parentId !== null && removedIds.has(parentId)))

    if (removed && type) {
      removedIds.add(id)
      pushDeletedId(write.delete, type.key, id)
    }
  }

  for (const row of context.storedRows) {
    if (row.mostra_parent_id !== null && removedIds.has(row.mostra_parent_id)) {
      pushDeletedId(write.delete, registry.area!.key, row.id)
    }
  }
}
