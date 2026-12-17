import type { Registry } from "../../registry/types/registry"
import type { RegistryCollection } from "../../collection/types/collection"
import type { SubmittedBlock, DocumentWrite } from "../types/document-write"
import { MedusaError } from "@medusajs/framework/utils"
import { listStoredBlocks } from "../blocks/list-stored-blocks"
import type { AreasWrite } from "../types/areas-write"
import { listAreaRows } from "../utils/list-area-rows"
import { pushAreaWrite } from "./push-area-write"
import { pushRemovedBlockDeletes } from "./push-removed-block-deletes"

/**
 * Adds to the write what the areas of the body need, at any depth. An area's row is created when none is
 * stored, and each block is created or updated. A stored block the save removes is deleted with everything in
 * its areas. Area rows come before the blocks in the creates, so every parent is written first. A block's
 * area row needs only its block's id, which a new block has before it is written.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param documentId - The document's id.
 * @param stored - The document as read before the save, or nothing for a new one.
 * @param submitted - Each area the body has, under its name.
 * @param write - The write to add the calls to.
 * @throws `UNEXPECTED_STATE` when the collection reaches no area model.
 */
export const pushDocumentAreasWrite = (
  registry: Registry,
  collection: RegistryCollection,
  documentId: string,
  stored: Record<string, unknown> | undefined,
  submitted: Record<string, SubmittedBlock[]>,
  write: DocumentWrite
): void => {
  const areas = collection.areas.filter(({ name }) => submitted[name])
  const ownerColumn = collection.areaLink?.ownerColumn

  if (!areas.length) {
    return
  }

  if (!registry.area || !ownerColumn) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Collection "${collection.slug}" has areas but no area model`
    )
  }

  const storedList = listStoredBlocks(registry, collection, stored)
  const storedBlocks = new Map(
    storedList.map((placed) => [placed.block.id as string, placed])
  )
  const context: AreasWrite = {
    registry,
    documentId,
    ownerColumn,
    storedRows: listAreaRows(stored),
    storedBlocks,
    write,
    blockCreates: [],
    keptIds: new Set(),
    replaced: new Set(),
  }

  for (const area of areas) {
    pushAreaWrite(context, area, null, submitted[area.name])
  }

  write.create.push(...context.blockCreates)
  pushRemovedBlockDeletes(context, storedList)
}
