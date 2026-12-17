import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import { listDocumentBlocks } from "../../../../../lib/document/blocks/list-document-blocks"
import type { Media } from "../../../../../lib/media-provider/types/media"
import { listOwnerMedia } from "./list-owner-media"

/**
 * Lists the records a read puts in place of the values of a document's media fields and of those of its
 * blocks, at any depth.
 *
 * @param collection - The document's collection, with the block types its areas reach.
 * @param content - The document as read, with its areas under their names.
 * @returns The records.
 */
export const listFormMedia = (
  collection: ClientCollection,
  content: Record<string, unknown>
): Media[] => {
  const media = listOwnerMedia(content, collection.fields)

  for (const { block, type } of listDocumentBlocks(collection, content)) {
    media.push(...listOwnerMedia(block, type?.fields ?? []))
  }

  return media
}
