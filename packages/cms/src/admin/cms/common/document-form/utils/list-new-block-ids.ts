import type { ClientCollection } from "../../../../../lib/collection/types/collection"
import { listDocumentBlocks } from "../../../../../lib/document/blocks/list-document-blocks"

/** The id the server gave a block the form holds without one. */
export type NewBlockId = {
  /** The block's dot path in the document: `sections.4.items.0`. */
  path: string
  /** The block's type. */
  type: unknown
  id: string
}

/**
 * Lists the ids the server gave the blocks a form saved without one, at any depth. The server keeps the
 * order of the blocks, so a block is found by its path.
 *
 * @param collection - The collection, reduced to what the form edits.
 * @param savedValues - The form's values as it saved them.
 * @param document - The document the server answered.
 * @returns The ids, empty when every block has one, or when the server gives them later, as it does for
 * a draft of a published document.
 */
export const listNewBlockIds = (
  collection: Pick<ClientCollection, "areas" | "blocks">,
  savedValues: Record<string, unknown>,
  document: Record<string, unknown>
): NewBlockId[] => {
  const answered = new Map(
    listDocumentBlocks(collection, document).map(({ path, block }) => [
      path,
      block,
    ])
  )

  return listDocumentBlocks(collection, savedValues).flatMap(
    ({ path, block }) => {
      const type = block.mostra_block_type
      const found = answered.get(path)

      return !block.id &&
        typeof found?.id === "string" &&
        found.mostra_block_type === type
        ? [{ path, type, id: found.id }]
        : []
    }
  )
}
