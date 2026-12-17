import type {
  StoreAreaSelection,
  StoreBlockSelection,
} from "../../types/store-selection"
import type { DocumentBlock } from "../../types/document-areas"
import { pickKeys } from "../../utils/pick-keys"

/**
 * Keeps the blocks of an area whose type the selection names, each as the selection says, in their order.
 * A block of a type its area no longer allows is left out.
 *
 * @param blocks - The area's blocks.
 * @param selection - What the store answers of the area.
 * @returns The blocks the store answers.
 */
export const pickAreaBlocks = (
  blocks: unknown,
  selection: StoreAreaSelection
): Record<string, unknown>[] =>
  ((blocks ?? []) as DocumentBlock[])
    .filter(
      (block) =>
        block.mostra_allowed !== false && selection[block.mostra_block_type]
    )
    .map((block) => pickBlock(block, selection[block.mostra_block_type]))

/**
 * Keeps of a block its `id`, its `mostra_block_type`, the fields the selection names and its areas, each
 * picked the same way.
 *
 * @param block - The block.
 * @param selection - What the store answers of its type here.
 * @returns The block the store answers.
 */
const pickBlock = (
  block: DocumentBlock,
  selection: StoreBlockSelection
): Record<string, unknown> => ({
  ...pickKeys(block, ["id", "mostra_block_type", ...selection.fields]),
  ...Object.fromEntries(
    Object.entries(selection.areas).map(([name, areaSelection]) => [
      name,
      pickAreaBlocks(block[name], areaSelection),
    ])
  ),
})
