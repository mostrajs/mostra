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
): DocumentBlock[] =>
  Object.values(registry.blocks)
    .flatMap(({ slug, relation }) =>
      ((row[relation] ?? []) as StoredBlockRow[]).map((block) => ({
        ...block,
        mostra_block_type: slug,
      }))
    )
    .sort(
      (first, second) =>
        first.mostra_rank - second.mostra_rank ||
        first.id.localeCompare(second.id)
    )
