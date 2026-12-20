import { listDocumentBlocks } from "../admin-shared/blocks/list-document-blocks"
import type { MediaSlot } from "../types/media-slot"
import type { ReadPlacement } from "../types/read-placement"
import { listOwnerSlots } from "./utils/list-owner-slots"

/**
 * Lists each media field of a document and of each of its blocks at any depth, with its path and its values.
 *
 * @param document - The document, with its areas under their names.
 * @param placement - Where the collection's documents have media.
 * @returns The fields, the document's first, then its blocks' in the document's order.
 */
export const listMediaSlots = (
  document: Record<string, unknown>,
  placement: ReadPlacement
): MediaSlot[] => {
  const slots = listOwnerSlots(document, placement.mediaFields, "")
  const blocks = listDocumentBlocks(placement, document)

  for (const { block, path, type } of blocks) {
    const fields = type?.mediaFields ?? []

    slots.push(...listOwnerSlots(block, fields, `${path}.`))
  }

  return slots
}
