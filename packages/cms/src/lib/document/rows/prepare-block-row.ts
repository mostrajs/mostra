import type { AreasWrite } from "../types/areas-write"
import type { RegistryArea } from "../../area/types/area"
import type { SubmittedBlock } from "../types/document-write"
import { prepareStoredValues } from "./prepare-stored-values"
import { isStoredBlock } from "./utils/is-stored-block"
import { generateEntityId } from "@medusajs/framework/utils"

/** How one submitted block is written: created, or updated in place. */
type BlockRowWrite = {
  action: "create" | "update"
  key: string
  row: Record<string, unknown>
}

/**
 * Decides how one submitted block's row is written. A block whose id and type match a stored block of
 * the document, at any depth, is updated with its values, its position as `mostra_rank` and its area; a stale
 * one, which carries no values, with its `mostra_rank` only, and keeps its area: `validate-cms-document` lets
 * a stale block through only where it is stored, so the area it is submitted in is its own. Any other
 * block is new, with an id from its model's prefix, so a changed type makes a new block. Its areas
 * are no columns, and are left out.
 *
 * @param context - The write so far, with the stored blocks.
 * @param area - The area the block is submitted in.
 * @param areaId - The id of that area's row.
 * @param block - The submitted block.
 * @param rank - The block's position in its area.
 * @returns The call the block needs.
 */
export const prepareBlockRow = (
  { registry, storedBlocks }: AreasWrite,
  area: RegistryArea,
  areaId: string,
  block: SubmittedBlock,
  rank: number
): BlockRowWrite => {
  const { id, mostra_block_type, ...columns } = block
  const { key, idPrefix, areas, fields } = registry.blocks[mostra_block_type]
  const values = prepareStoredValues(
    fields,
    Object.fromEntries(
      Object.entries(columns).filter(
        ([name]) => !areas.some((blockArea) => blockArea.name === name)
      )
    )
  )
  const known = id === undefined ? undefined : storedBlocks.get(id)

  if (!known || !isStoredBlock(block, known.block)) {
    return {
      action: "create",
      key,
      row: {
        id: generateEntityId(undefined, idPrefix),
        ...values,
        mostra_rank: rank,
        mostra_area_id: areaId,
      },
    }
  }

  if (!area.blocks.includes(mostra_block_type)) {
    return { action: "update", key, row: { id, mostra_rank: rank } }
  }

  return {
    action: "update",
    key,
    row: { id, ...values, mostra_rank: rank, mostra_area_id: areaId },
  }
}
