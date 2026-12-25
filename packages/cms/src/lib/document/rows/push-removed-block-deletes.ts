import type { AreasWrite } from "../types/areas-write"
import type { PlacedBlock } from "../admin-shared/types/document-shape"
import type { RegistryBlock } from "../../block"
import { listRemovedBlocks } from "./utils/list-removed-blocks"
import { pushDeletedId } from "./utils/push-deleted-id"

/**
 * Adds to the delete calls each stored block the save removes, then the area rows of the removed blocks'
 * areas. The area rows come last, so their cascade finds no block still live to soft-delete twice.
 *
 * @param areasWrite - The write, with the kept blocks and the replaced areas.
 * @param storedPlacedBlocks - The document's stored blocks, in the order `listDocumentBlocks` lists them.
 */
export const pushRemovedBlockDeletes = (
  areasWrite: AreasWrite,
  storedPlacedBlocks: PlacedBlock<RegistryBlock>[]
): void => {
  const { registry, storedAreaRows, write } = areasWrite
  const removed = listRemovedBlocks(areasWrite, storedPlacedBlocks)
  const removedIds = new Set(removed.map(({ id }) => id))

  for (const { serviceKey, id } of removed) {
    pushDeletedId(write.delete, serviceKey, id)
  }

  for (const { id, mostra_parent_id } of storedAreaRows) {
    if (mostra_parent_id !== null && removedIds.has(mostra_parent_id)) {
      pushDeletedId(write.delete, registry.areaModel!.key, id)
    }
  }
}
