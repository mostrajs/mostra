import type { Registry } from "../../registry/types/registry"
import type { RegistryCollection } from "../../collection/types/collection"
import type { SubmittedBlock, DocumentWrite } from "../types/document-write"
import { MedusaError } from "@medusajs/framework/utils"
import { listDocumentBlocks } from "../blocks/list-document-blocks"
import { buildDocumentShape } from "../blocks/build-document-shape"
import type { AreasWrite } from "../types/areas-write"
import type { DocumentAreaRow } from "../types/document-areas"
import { pushAreaWrite } from "./push-area-write"
import { pushRemovedBlockDeletes } from "./push-removed-block-deletes"

/**
 * Adds to the write what the areas the body holds need, at any depth: each area's row
 * created when none is stored, each block created or updated, and each stored block the save removes
 * deleted with what it held. Area rows come before the blocks in the creates, so every parent is written
 * first; a block's area row needs only its block's id, which a new block has before it is written.
 *
 * @param registry - The resolved registry.
 * @param collection - The document's collection.
 * @param documentId - The document's id.
 * @param stored - The document as read before the save, or nothing for a new one.
 * @param submitted - Each area the body holds, under its name.
 * @param write - The write to add the calls to.
 * @throws `UNEXPECTED_STATE` when the collection reaches no area model.
 */
export const pushAreasWrite = (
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

  const storedList = listDocumentBlocks(
    buildDocumentShape(registry, collection),
    stored ?? {}
  )
  const context: AreasWrite = {
    registry,
    documentId,
    ownerColumn,
    storedRows: (stored?.mostra_areas ?? []) as DocumentAreaRow[],
    storedBlocks: new Map(
      storedList.map((placed) => [placed.block.id as string, placed])
    ),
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
