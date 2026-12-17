import type { Registry } from "../../../registry/types/registry"
import type { DocumentAreaRow, DocumentBlock } from "../../types/document-areas"
import { StoredBlockRow } from "../../types/document-areas"

/**
 * Gathers an area row's blocks across the configured block types, each with its type.
 *
 * @param registry - The resolved registry.
 * @param row - The area's row, with the block rows under their relations.
 * @returns The blocks in `mostra_rank` order; ties fall back to the id, so the order is stable.
 */
export const listAreaRowBlocks = (
  registry: Registry,
  row: DocumentAreaRow
): DocumentBlock[] => {
  const blocks: (StoredBlockRow & DocumentBlock)[] = []

  for (const { slug, relation } of Object.values(registry.blocks)) {
    const blockRows = (row[relation] ?? []) as StoredBlockRow[]

    for (const blockRow of blockRows) {
      blocks.push({ ...blockRow, mostra_block_type: slug })
    }
  }

  return blocks.sort(
    (first, second) =>
      first.mostra_rank - second.mostra_rank ||
      first.id.localeCompare(second.id)
  )
}
